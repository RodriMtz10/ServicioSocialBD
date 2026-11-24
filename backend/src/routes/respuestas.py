import csv
import io
import re
from datetime import date, datetime
from typing import NamedTuple

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile
from openpyxl import load_workbook
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.db.database import get_db
from src.db.models import Envio, Formulario, Respuesta, Usuario
from src.services.metricas import COLUMNAS_FORMS, SIN_CARRERA, calcular, normalizar
from src.services.seguridad import admin_actual

router = APIRouter(
    prefix="/formularios/{formulario_id}",
    tags=["respuestas"],
    dependencies=[Depends(admin_actual)],
)

MAX_BYTES = 10 * 1024 * 1024
MAX_FILAS = 50_000
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class Columna(NamedTuple):
    indice: int
    titulo: str
    norm: str


# ---------- utilidades de lectura ----------

def _celda(fila, i):
    return fila[i] if i is not None and i < len(fila) else None


def _texto(valor) -> str:
    if valor is None:
        return ""
    if isinstance(valor, float) and valor.is_integer():
        valor = int(valor)
    return " ".join(str(valor).split())


def _a_fecha(valor) -> datetime | None:
    if isinstance(valor, datetime):
        return valor
    if isinstance(valor, date):
        return datetime(valor.year, valor.month, valor.day)
    if isinstance(valor, str):
        try:
            return datetime.fromisoformat(valor.strip())
        except ValueError:
            return None
    return None


def _valor_json(valor):
    """Convierte una celda a algo que se pueda guardar como JSON."""
    if valor is None:
        return None
    if isinstance(valor, bool):
        return valor
    if isinstance(valor, datetime) or isinstance(valor, date):
        return valor.isoformat()
    if isinstance(valor, float) and valor.is_integer():
        return int(valor)
    if isinstance(valor, (int, float)):
        return valor
    texto = str(valor).strip()
    return texto or None


def _es_numerica(filas, i) -> bool:
    hay = False
    for fila in filas:
        v = _celda(fila, i)
        if v is None or str(v).strip() == "":
            continue
        try:
            float(str(v).strip())
        except ValueError:
            return False
        hay = True
    return hay


def _resolver(objetivo, candidatas, filas) -> Columna | None:
    """Encuentra la columna cuyo título coincide con lo que escribió el usuario."""
    obj = normalizar(objetivo)
    if not obj:
        return None
    for c in candidatas:
        if c.norm == obj:
            return c
    parciales = [c for c in candidatas if obj in c.norm]
    # Prefiere columnas de texto: evita confundir "carrera" con preguntas de escala o de años
    for c in parciales:
        if not _es_numerica(filas, c.indice):
            return c
    return parciales[0] if parciales else None


def _leer_respuestas(contenido: bytes, objetivo_carrera: str | None, objetivo_correo: str | None) -> dict:
    try:
        libro = load_workbook(io.BytesIO(contenido), read_only=True, data_only=True)
    except Exception:
        raise HTTPException(400, "No se pudo leer el archivo. Verifica que sea el .xlsx de resultados de Forms")

    try:
        hoja = libro.worksheets[0]
        # Forms declara que la hoja mide una sola celda; sin esto solo se leería la columna A
        hoja.reset_dimensions()
        iterador = hoja.iter_rows(values_only=True)
        encabezado = next(iterador, None)
        if not encabezado:
            raise HTTPException(400, "El archivo está vacío")
        filas = []
        for fila in iterador:
            if all(c is None or str(c).strip() == "" for c in fila):
                continue
            filas.append(fila)
            if len(filas) > MAX_FILAS:
                raise HTTPException(400, f"El archivo supera las {MAX_FILAS} filas")
    finally:
        libro.close()

    columnas = [
        Columna(i, _texto(t), normalizar(t))
        for i, t in enumerate(encabezado)
        if t is not None and _texto(t)
    ]
    por_norm: dict[str, Columna] = {}
    for c in columnas:
        por_norm.setdefault(c.norm, c)

    def interna(*nombres):
        return next((por_norm[n] for n in nombres if n in por_norm), None)

    c_id = interna("id")
    if c_id is None:
        raise HTTPException(
            400, "No se encontró la columna 'ID'. ¿Es el archivo de resultados que exporta Microsoft Forms?"
        )
    c_fecha = interna("hora de finalizacion", "completion time", "hora de inicio", "start time")

    # Preguntas = todo lo que no sea una columna que Forms agrega sola. Títulos repetidos se numeran.
    preguntas, usados = [], {}
    for c in columnas:
        if c.norm in COLUMNAS_FORMS:
            continue
        usados[c.titulo] = usados.get(c.titulo, 0) + 1
        titulo = c.titulo if usados[c.titulo] == 1 else f"{c.titulo} ({usados[c.titulo]})"
        preguntas.append(Columna(c.indice, titulo, c.norm))

    if objetivo_correo:
        c_correo = _resolver(objetivo_correo, preguntas, filas)
    else:
        c_correo = next(
            (c for c in preguntas if any(k in c.norm for k in ("correo", "email", "e-mail"))), None
        )
    c_carrera = _resolver(objetivo_carrera, preguntas, filas) if objetivo_carrera else None

    registros, omitidas, sin_correo = {}, 0, 0
    for fila in filas:
        id_externo = _texto(_celda(fila, c_id.indice))
        if not id_externo:
            omitidas += 1
            continue
        correo = _texto(_celda(fila, c_correo.indice)).lower() if c_correo else ""
        correo = correo if EMAIL_RE.match(correo) else None
        if correo is None:
            sin_correo += 1
        datos = {}
        for c in preguntas:
            v = _valor_json(_celda(fila, c.indice))
            if v is not None:
                datos[c.titulo] = v
        registros[id_externo] = {
            "id_externo": id_externo,
            "fecha": _a_fecha(_celda(fila, c_fecha.indice)) if c_fecha else None,
            "correo": correo,
            "carrera": (_texto(_celda(fila, c_carrera.indice)) or None) if c_carrera else None,
            "datos": datos,
        }

    return {
        "registros": registros,
        "omitidas": omitidas,
        "sin_correo": sin_correo,
        "filas": len(filas),
        "encabezados": [c.titulo for c in columnas],
        "col_correo": c_correo.titulo if c_correo else None,
        "col_carrera": c_carrera.titulo if c_carrera else None,
    }


# ---------- importar ----------

@router.post("/respuestas/importar")
async def importar(
    formulario_id: int,
    archivo: UploadFile = File(...),
    confirmar: bool = False,
    columna_correo: str | None = None,
    db: Session = Depends(get_db),
):
    """Con confirmar=false solo muestra la vista previa; con confirmar=true guarda."""
    form = db.get(Formulario, formulario_id)
    if form is None:
        raise HTTPException(404, "Formulario no encontrado")
    if not (archivo.filename or "").lower().endswith(".xlsx"):
        raise HTTPException(400, "El archivo debe ser .xlsx")
    contenido = await archivo.read(MAX_BYTES + 1)
    if len(contenido) > MAX_BYTES:
        raise HTTPException(413, "El archivo supera los 10 MB")

    datos = _leer_respuestas(contenido, form.columna_carrera, columna_correo)
    registros = datos["registros"]

    existentes = {
        r.id_externo: r
        for r in db.scalars(select(Respuesta).where(Respuesta.formulario_id == formulario_id))
    }
    usuarios_por_correo = {
        correo.lower(): carrera
        for correo, carrera in db.execute(select(Usuario.correo, Usuario.carrera)).all()
    }
    correos_usuarios = set(usuarios_por_correo)

    nuevas = actualizadas = 0
    for id_externo, reg in registros.items():
        # La carrera del padrón de alumnos es la fuente principal. Si no hay
        # coincidencia por correo, conservamos la carrera indicada en Forms.
        reg["carrera"] = usuarios_por_correo.get((reg["correo"] or "").lower()) or reg["carrera"]
        actual = existentes.get(id_externo)
        if actual is None:
            nuevas += 1
            if confirmar:
                db.add(Respuesta(formulario_id=formulario_id, **reg))
        else:
            actualizadas += 1
            if confirmar:
                for campo in ("fecha", "correo", "carrera", "datos"):
                    setattr(actual, campo, reg[campo])
    if confirmar:
        db.commit()

    advertencias = []
    if datos["col_carrera"] is None:
        buscada = f"'{form.columna_carrera}'" if form.columna_carrera else "(el formulario no tiene pregunta de carrera registrada)"
        advertencias.append(
            f"No se encontró la pregunta de carrera {buscada}. Se utilizará la carrera del padrón de alumnos cuando la respuesta pueda vincularse por correo."
        )
    if datos["col_correo"] is None:
        advertencias.append("No se encontró una pregunta de correo: no se podrá calcular quién respondió")
    elif datos["sin_correo"]:
        advertencias.append(f"{datos['sin_correo']} respuestas no traen un correo válido")

    carreras = {}
    for reg in registros.values():
        c = reg["carrera"] or SIN_CARRERA
        carreras[c] = carreras.get(c, 0) + 1

    return {
        "guardado": confirmar,
        "filas_leidas": datos["filas"],
        "nuevas": nuevas,
        "actualizadas": actualizadas,
        "omitidas_sin_id": datos["omitidas"],
        "vinculadas_a_usuarios": sum(1 for r in registros.values() if r["correo"] in correos_usuarios),
        "columna_correo_detectada": datos["col_correo"],
        "columna_carrera_detectada": datos["col_carrera"],
        "carreras_en_respuestas": [{"carrera": c, "total": n} for c, n in sorted(carreras.items())],
        "advertencias": advertencias,
        "vista_previa": [
            {k: (v.isoformat(sep=" ") if isinstance(v, datetime) else v)
             for k, v in reg.items() if k != "datos"}
            for reg in list(registros.values())[:5]
        ],
        "encabezados": datos["encabezados"],
    }


# ---------- métricas y exportación ----------

def _cargar(db: Session, formulario_id: int):
    form = db.get(Formulario, formulario_id)
    if form is None:
        raise HTTPException(404, "Formulario no encontrado")
    filas = db.execute(
        select(Respuesta.id_externo, Respuesta.fecha, Respuesta.correo, Respuesta.carrera, Respuesta.datos)
        .where(Respuesta.formulario_id == formulario_id)
        .order_by(Respuesta.fecha, Respuesta.id)
    ).all()
    usuarios = {
        (correo or "").lower(): carrera
        for correo, carrera in db.execute(select(Usuario.correo, Usuario.carrera)).all()
    }
    respuestas = [
        {
            "id_externo": i,
            "fecha": f,
            "correo": c,
            # Prioriza la carrera del padrón y usa Forms como respaldo.
            "carrera": usuarios.get((c or "").lower()) or ca,
            "datos": d or {},
        }
        for i, f, c, ca, d in filas
    ]
    enviados = [
        (c, ca)
        for c, ca in db.execute(
            select(Usuario.correo, Usuario.carrera)
            .join(Envio, Envio.usuario_id == Usuario.id)
            .where(Envio.formulario_id == formulario_id, Envio.estado == "enviado")
        ).all()
    ]
    return form, respuestas, usuarios, enviados


@router.get("/metricas")
def metricas(
    formulario_id: int,
    carreras: list[str] | None = Query(default=None),
    db: Session = Depends(get_db),
):
    """Datos para el dashboard. Para filtrar: ?carreras=Sistemas&carreras=Industrial"""
    form, respuestas, usuarios, enviados = _cargar(db, formulario_id)
    resultado = calcular(respuestas, usuarios, enviados, set(carreras) if carreras else None)
    return {
        "formulario": {"id": form.id, "nombre": form.nombre, "estado": form.estado},
        "carreras_seleccionadas": carreras or [],
        **resultado,
    }


def _seguro_csv(valor):
    """Evita que Excel ejecute como fórmula una respuesta que empiece con = + - @"""
    if isinstance(valor, str) and valor[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + valor
    return valor


@router.get("/respuestas/exportar")
def exportar(
    formulario_id: int,
    carreras: list[str] | None = Query(default=None),
    db: Session = Depends(get_db),
):
    form, respuestas, usuarios, _ = _cargar(db, formulario_id)
    filtro = set(carreras) if carreras else None

    titulos, vistos = [], set()
    for r in respuestas:
        for t in r["datos"]:
            if t not in vistos:
                vistos.add(t)
                titulos.append(t)

    salida = io.StringIO()
    escritor = csv.writer(salida)
    escritor.writerow([_seguro_csv(t) for t in ["id", "fecha", "correo", "carrera"] + titulos])
    for r in respuestas:
        carrera = r["carrera"] or SIN_CARRERA
        if filtro and carrera not in filtro:
            continue
        fila = [
            r["id_externo"],
            r["fecha"].isoformat(sep=" ") if r["fecha"] else "",
            r["correo"] or "",
            carrera,
        ] + [r["datos"].get(t, "") for t in titulos]
        escritor.writerow([_seguro_csv(v) for v in fila])

    return Response(
        content="\ufeff" + salida.getvalue(),  # el BOM hace que Excel muestre bien los acentos
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="respuestas_formulario_{form.id}.csv"'},
    )