import io
import re
import unicodedata

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from openpyxl import load_workbook
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from src.db.database import get_db
from src.db.models import Usuario
from src.services.seguridad import admin_actual

router = APIRouter(
    prefix="/usuarios",
    tags=["usuarios"],
    dependencies=[Depends(admin_actual)],
)

MAX_BYTES = 10 * 1024 * 1024
MAX_FILAS = 50_000
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

ALIAS_CORREO = ("correo", "email", "e-mail", "mail")
ALIAS_NOMBRE = ("nombre",)
ALIAS_CARRERA = ("carrera", "programa", "licenciatura", "ingenieria")


def _normalizar(texto) -> str:
    """'Correó ' -> 'correo'"""
    t = unicodedata.normalize("NFKD", str(texto or ""))
    return t.encode("ascii", "ignore").decode().strip().lower()


def _celda(fila, i) -> str:
    if i is None or i >= len(fila) or fila[i] is None:
        return ""
    return " ".join(str(fila[i]).split())


def _buscar_columna(columnas: dict[str, int], alias: tuple) -> int | None:
    # Primero coincidencia exacta, luego "contiene" (ej. "correo institucional")
    for a in alias:
        if a in columnas:
            return columnas[a]
    for nombre, i in columnas.items():
        if any(a in nombre for a in alias):
            return i
    return None


def _procesar_filas(filas, i_correo, i_nombre, i_carrera) -> dict:
    registros: dict[str, dict] = {}
    leidas = duplicados = omitidos = 0
    for fila in filas:
        if all(c is None or str(c).strip() == "" for c in fila):
            continue  # fila vacía
        leidas += 1
        if leidas > MAX_FILAS:
            raise HTTPException(400, f"El archivo supera las {MAX_FILAS} filas")

        correo = _celda(fila, i_correo).lower()
        if not EMAIL_RE.match(correo):
            omitidos += 1
            continue
        if correo in registros:
            duplicados += 1
            continue
        # El nombre es opcional: sin nombre, la persona queda identificada solo por su correo
        registros[correo] = {"correo": correo, "nombre": _celda(fila, i_nombre) or None, "carrera": _celda(fila, i_carrera) or None}
    return {"registros": registros, "leidas": leidas, "duplicados": duplicados, "omitidos": omitidos}


def _leer_excel(contenido: bytes) -> dict:
    try:
        libro = load_workbook(io.BytesIO(contenido), read_only=True, data_only=True)
    except Exception:
        raise HTTPException(400, "No se pudo leer el archivo. Verifica que sea un .xlsx válido")

    try:
        vistos = []
        for hoja in libro.worksheets:  # revisa todas las hojas
            hoja.reset_dimensions()  # algunos Excel declaran un tamaño de 1 celda y solo se leería la columna A
            filas = hoja.iter_rows(values_only=True)
            for _ in range(10):  # busca el encabezado en las primeras 10 filas
                encabezado = next(filas, None)
                if encabezado is None:
                    break
                columnas: dict[str, int] = {}
                for i, c in enumerate(encabezado):
                    nombre = _normalizar(c)
                    if nombre and nombre not in columnas:
                        columnas[nombre] = i
                if not columnas:
                    continue

                vistos.append(f"hoja '{hoja.title}': {list(columnas)}")
                i_correo = _buscar_columna(columnas, ALIAS_CORREO)
                if i_correo is not None:
                    return _procesar_filas(filas, i_correo, _buscar_columna(columnas, ALIAS_NOMBRE), _buscar_columna(columnas, ALIAS_CARRERA))

        detalle = " | ".join(vistos[:5]) or "no se encontró ningún contenido"
        raise HTTPException(400, f"No se encontró la columna 'Correo'. Encabezados leídos: {detalle}")
    finally:
        libro.close()


@router.post("/importar")
async def importar(
    archivo: UploadFile = File(...),
    confirmar: bool = False,
    modo: str = "agregar",
    db: Session = Depends(get_db),
):
    """Con confirmar=false solo devuelve la vista previa; con confirmar=true guarda."""
    if not (archivo.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(400, "El archivo debe ser .xlsx")
    contenido = await archivo.read(MAX_BYTES + 1)
    if len(contenido) > MAX_BYTES:
        raise HTTPException(413, "El archivo supera los 10 MB")

    if modo not in ("agregar", "reemplazar"):
        raise HTTPException(400, "El modo debe ser 'agregar' o 'reemplazar'")

    datos = _leer_excel(contenido)
    registros = datos["registros"]
    existentes = {u.correo: u for u in db.scalars(select(Usuario))}
    lote_anterior = db.scalar(select(func.max(Usuario.lote))) or 0
    lote = lote_anterior + 1

    nuevos = ya_existian = actualizados = 0
    if confirmar and modo == "agregar" and lote_anterior > 0:
        # Conserva a los integrantes de la lista vigente y agrega los del nuevo archivo.
        db.query(Usuario).filter(Usuario.lote == lote_anterior).update({Usuario.lote: lote}, synchronize_session=False)
    elif confirmar and modo == "reemplazar":
        # Los usuarios históricos no se borran para conservar sus envíos y respuestas.
        db.query(Usuario).update({Usuario.lote: 0}, synchronize_session=False)

    for correo, reg in registros.items():
        usuario = existentes.get(correo)
        if usuario is None:
            nuevos += 1
            if confirmar:
                db.add(Usuario(lote=lote, **reg))
        else:
            ya_existian += 1
            if confirmar:
                usuario.lote = lote  # vuelve a estar en la lista vigente
            cambio = False
            if reg["carrera"] and usuario.carrera != reg["carrera"]:
                cambio = True
                if confirmar:
                    usuario.carrera = reg["carrera"]
            if reg["nombre"] and usuario.nombre != reg["nombre"]:
                # Una celda vacía del Excel nunca borra el nombre que ya está guardado
                cambio = True
                if confirmar:
                    usuario.nombre = reg["nombre"]
            if cambio:
                actualizados += 1
    if confirmar:
        db.commit()
        lista_actual = db.scalar(select(func.count(Usuario.id)).where(Usuario.lote == lote))
    else:
        lista_actual = len(registros)

    return {
        "guardado": confirmar,
        "filas_leidas": datos["leidas"],
        "validos": len(registros),
        "lista_actual": lista_actual,
        "nuevos": nuevos,
        "ya_existian": ya_existian,
        "actualizados": actualizados,
        "sin_nombre": sum(1 for r in registros.values() if not r["nombre"]),
        "duplicados_en_archivo": datos["duplicados"],
        "omitidos_sin_correo_valido": datos["omitidos"],
        "vista_previa": list(registros.values())[:20],
    }


@router.get("/resumen")
def resumen(db: Session = Depends(get_db)):
    lote = db.scalar(select(func.max(Usuario.lote))) or 0
    return {
        "total_guardados": db.scalar(select(func.count(Usuario.id))),
        "lista_actual": db.scalar(select(func.count(Usuario.id)).where(Usuario.lote == lote)) if lote else 0,
        "sin_nombre": db.scalar(
            select(func.count(Usuario.id)).where(Usuario.lote == lote, Usuario.nombre.is_(None))
        ) if lote else 0,
    }

@router.get("")
def listar_usuarios(incluir_inactivos: bool = False, db: Session = Depends(get_db)):
    """Devuelve la lista vigente; opcionalmente incluye usuarios de lotes anteriores."""
    consulta = select(Usuario).order_by(Usuario.nombre, Usuario.correo)
    if not incluir_inactivos:
        lote = db.scalar(select(func.max(Usuario.lote))) or 0
        consulta = consulta.where(Usuario.lote == lote) if lote else consulta.where(Usuario.id == -1)
    return [
        {"id": u.id, "nombre": u.nombre, "correo": u.correo, "carrera": u.carrera, "lote": u.lote}
        for u in db.scalars(consulta)
    ]


@router.post("/vaciar")
def vaciar_lista(db: Session = Depends(get_db)):
    """Retira la lista vigente sin borrar usuarios históricos ni sus envíos."""
    lote = db.scalar(select(func.max(Usuario.lote))) or 0
    if lote:
        db.query(Usuario).filter(Usuario.lote == lote).update({Usuario.lote: 0}, synchronize_session=False)
        db.commit()
    return {"guardado": True, "lista_actual": 0}
