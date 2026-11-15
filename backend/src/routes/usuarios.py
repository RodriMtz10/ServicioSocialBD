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
ALIAS_CARRERA = ("carrera",)


def _normalizar(texto) -> str:
    """'Carrera ' -> 'carrera', 'Correó' -> 'correo'."""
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
        registros[correo] = {
            "correo": correo,
            "nombre": _celda(fila, i_nombre) or None,
            "carrera": _celda(fila, i_carrera) or None,
        }
    return {"registros": registros, "leidas": leidas, "duplicados": duplicados, "omitidos": omitidos}


def _leer_excel(contenido: bytes) -> dict:
    try:
        libro = load_workbook(io.BytesIO(contenido), read_only=True, data_only=True)
    except Exception:
        raise HTTPException(400, "No se pudo leer el archivo. Verifica que sea un .xlsx válido")

    try:
        vistos = []
        for hoja in libro.worksheets:  # revisa todas las hojas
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
                    return _procesar_filas(
                        filas,
                        i_correo,
                        _buscar_columna(columnas, ALIAS_NOMBRE),
                        _buscar_columna(columnas, ALIAS_CARRERA),
                    )

        detalle = " | ".join(vistos[:5]) or "no se encontró ningún contenido"
        raise HTTPException(400, f"No se encontró la columna 'Correo'. Encabezados leídos: {detalle}")
    finally:
        libro.close()


@router.post("/importar")
async def importar(
    archivo: UploadFile = File(...),
    confirmar: bool = False,
    db: Session = Depends(get_db),
):
    """Con confirmar=false solo devuelve la vista previa; con confirmar=true guarda."""
    if not (archivo.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(400, "El archivo debe ser .xlsx")
    contenido = await archivo.read(MAX_BYTES + 1)
    if len(contenido) > MAX_BYTES:
        raise HTTPException(413, "El archivo supera los 10 MB")

    datos = _leer_excel(contenido)
    registros = datos["registros"]
    existentes = {u.correo: u for u in db.scalars(select(Usuario))}

    nuevos = actualizados = 0
    for correo, reg in registros.items():
        usuario = existentes.get(correo)
        if usuario is None:
            nuevos += 1
            if confirmar:
                db.add(Usuario(**reg))
        else:
            # Las celdas vacías del Excel nunca borran lo que ya está guardado
            cambios = {
                k: v for k, v in reg.items()
                if k != "correo" and v and getattr(usuario, k) != v
            }
            if cambios:
                actualizados += 1
                if confirmar:
                    for campo, valor in cambios.items():
                        setattr(usuario, campo, valor)
    if confirmar:
        db.commit()

    return {
        "guardado": confirmar,
        "filas_leidas": datos["leidas"],
        "validos": len(registros),
        "nuevos": nuevos,
        "actualizados": actualizados,
        "duplicados_en_archivo": datos["duplicados"],
        "omitidos_sin_correo_valido": datos["omitidos"],
        "vista_previa": list(registros.values())[:20],
    }


@router.get("/resumen")
def resumen(db: Session = Depends(get_db)):
    total = db.scalar(select(func.count(Usuario.id)))
    filas = db.execute(select(Usuario.carrera, func.count()).group_by(Usuario.carrera)).all()
    return {
        "total": total,
        "por_carrera": [{"carrera": c or "Sin carrera", "total": n} for c, n in filas],
    }