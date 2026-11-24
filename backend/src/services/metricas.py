import unicodedata
from collections import Counter
from datetime import timedelta
from statistics import mean

# Columnas que Microsoft Forms agrega solas al exportar (no son preguntas)
COLUMNAS_FORMS = {
    "id", "hora de inicio", "hora de finalizacion", "correo electronico", "nombre",
    "hora de la ultima modificacion",
    "start time", "completion time", "email", "name", "last modified time",
}

# Preguntas con datos personales: se guardan, pero no se grafican
SENSIBLES = ("correo", "email", "e-mail", "numero de control", "nombre completo", "escribe tu nombre")

SIN_CARRERA = "Sin carrera"


def normalizar(texto) -> str:
    """Minúsculas, sin acentos y sin espacios raros (los títulos de Forms traen \xa0 y saltos de línea)."""
    t = unicodedata.normalize("NFKD", str(texto or ""))
    t = t.encode("ascii", "ignore").decode()
    return " ".join(t.lower().split())


def es_sensible(titulo: str) -> bool:
    n = normalizar(titulo)
    return any(s in n for s in SENSIBLES)


def _a_numero(valor):
    if isinstance(valor, bool):
        return None
    if isinstance(valor, (int, float)):
        return float(valor)
    if isinstance(valor, str):
        try:
            return float(valor.strip())
        except ValueError:
            return None
    return None


def _opciones(cuenta: Counter, total: int) -> list[dict]:
    return [
        {"opcion": op, "total": n, "porcentaje": round(100 * n / total, 1)}
        for op, n in cuenta.most_common()
    ]


def analizar_pregunta(titulo: str, valores: list) -> dict:
    """Decide el tipo de pregunta según sus respuestas y calcula lo necesario para graficarla."""
    valores = [v for v in valores if v is not None and str(v).strip() != ""]
    n = len(valores)
    base = {"pregunta": titulo, "respondidas": n}
    if n == 0:
        return {**base, "tipo": "texto", "total": 0, "muestras": []}

    # 1) Escala 1 a 5
    numeros = [_a_numero(v) for v in valores]
    if all(x is not None for x in numeros):
        if all(x.is_integer() and 1 <= x <= 5 for x in numeros):
            dist = Counter(int(x) for x in numeros)
            return {
                **base,
                "tipo": "escala",
                "promedio": round(mean(numeros), 2),
                "distribucion": {str(k): dist.get(k, 0) for k in range(1, 6)},
            }
        # otros números (por ejemplo años): se tratan como opciones
        valores = [str(int(x)) if x.is_integer() else str(x) for x in numeros]

    # 2) Selección múltiple: Forms separa las opciones con ";"
    if any(";" in str(v) for v in valores):
        cuenta = Counter()
        for v in valores:
            for opcion in str(v).split(";"):
                opcion = opcion.strip()
                if opcion:
                    cuenta[opcion] += 1
        return {**base, "tipo": "multiple", "opciones": _opciones(cuenta, n)}

    # 3) Opción única (pocas respuestas distintas y que se repiten) o texto abierto
    textos = [str(v).strip() for v in valores]
    cuenta = Counter(textos)
    distintos = len(cuenta)
    if distintos <= 15 and distintos <= max(3, 0.6 * n):
        return {**base, "tipo": "opcion", "opciones": _opciones(cuenta, n)}
    return {**base, "tipo": "texto", "total": n, "muestras": [t[:300] for t in textos[-10:]][::-1]}


def calcular(respuestas: list[dict], usuarios: dict, enviados: list, filtro: set | None) -> dict:
    """
    respuestas: [{fecha, correo, carrera (la que eligió la persona en el formulario), datos}]
    usuarios:   {correo: ...} de la base importada (solo importan los correos)
    enviados:   [(correo, ...)] de los envíos en estado 'enviado'
    filtro:     conjunto de carreras, o None para todas
    """
    def carrera_de(r):
        # La carrera sale SOLO de la lista desplegable del formulario
        return r["carrera"] or SIN_CARRERA

    todas = [(r, carrera_de(r)) for r in respuestas]
    sel = [(r, c) for r, c in todas if not filtro or c in filtro]

    # --- Tasa de respuesta: solo global, porque la base de correos no trae carrera
    correos_enviados = {e[0] for e in enviados}
    correos_resp = {r["correo"] for r in respuestas if r["correo"]}
    entregados = len(correos_enviados)
    respondidos = len(correos_enviados & correos_resp)
    hay_filtro = bool(filtro)

    # --- Respuestas por carrera
    conteo = Counter(c for _, c in sel)
    por_carrera = [
        {"carrera": c, "respuestas": n, "porcentaje": round(100 * n / len(sel), 1)}
        for c, n in conteo.most_common()
    ]

    # --- Respuestas por día (rellena los días sin respuestas con 0)
    dias = Counter(r["fecha"].date() for r, _ in sel if r["fecha"])
    por_dia = []
    if dias:
        d, fin = min(dias), max(dias)
        while d <= fin:
            por_dia.append({"fecha": d.isoformat(), "respuestas": dias.get(d, 0)})
            d += timedelta(days=1)

    # --- Resultados por pregunta
    titulos, vistos = [], set()
    for r in respuestas:
        for t in r["datos"]:
            if t not in vistos:
                vistos.add(t)
                titulos.append(t)
    preguntas = [
        analizar_pregunta(t, [r["datos"].get(t) for r, _ in sel])
        for t in titulos
        if not es_sensible(t)
    ]

    avisos = []
    if hay_filtro:
        avisos.append(
            "La tasa de respuesta y 'por responder' no se pueden calcular por carrera "
            "porque la base de correos no incluye la carrera"
        )

    return {
        "kpis": {
            "respuestas": len(sel),
            "entregados": entregados,
            "respondidos": respondidos,
            "tasa_respuesta": None if hay_filtro or not entregados else round(respondidos / entregados, 4),
            "por_responder": None if hay_filtro else entregados - respondidos,
        },
        "por_carrera": por_carrera,
        "por_dia": por_dia,
        "preguntas": preguntas,
        "carreras_disponibles": sorted({c for _, c in todas}),
        "sin_vincular": sum(1 for r, _ in sel if r["correo"] not in usuarios),
        "avisos": avisos,
    }