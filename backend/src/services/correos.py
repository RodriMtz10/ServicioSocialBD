import os
import smtplib
from email.message import EmailMessage
from urllib.parse import quote

from dotenv import load_dotenv
from fastapi import HTTPException

from src.db.models import Formulario

load_dotenv()

MARCADOR_CORREO = "CORREO_USUARIO"

ASUNTO = "Tu opinión es importante: {formulario}"
CUERPO = """Hola{saludo},

Te invitamos a responder el siguiente formulario: {formulario}.

{enlace}

Gracias por tu tiempo.
"""


def _modo() -> str:
    return os.getenv("EMAIL_MODE", "consola").lower()


def modo_real() -> bool:
    return _modo() == "smtp"


def verificar_configuracion() -> None:
    if _modo() == "smtp":
        faltan = [v for v in ("EMAIL_FROM", "SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD") if not os.getenv(v)]
        if faltan:
            raise HTTPException(503, f"Falta configurar el envío en .env: {', '.join(faltan)}")
    elif _modo() != "consola":
        raise HTTPException(503, "EMAIL_MODE debe ser 'consola' o 'smtp'")


def validar_formulario(form: Formulario) -> None:
    if form.prellenar_correo and MARCADOR_CORREO not in form.url:
        raise HTTPException(
            422,
            f"El enlace debe contener el marcador {MARCADOR_CORREO} en la pregunta del correo "
            "(se genera con 'Obtener URL con respuestas rellenadas' en Microsoft Forms)",
        )


def construir_enlace(form: Formulario, correo: str) -> str:
    if not form.prellenar_correo:
        return form.url
    return form.url.replace(MARCADOR_CORREO, quote(correo, safe=""))


def redactar(form: Formulario, nombre: str | None, correo: str) -> tuple[str, str]:
    saludo = f" {nombre}" if nombre else ""
    asunto = ASUNTO.format(formulario=form.nombre)
    cuerpo = CUERPO.format(saludo=saludo, formulario=form.nombre, enlace=construir_enlace(form, correo))
    return asunto, cuerpo


def enviar_correo(destino: str, asunto: str, texto: str) -> None:
    if not modo_real():
        print(f"\n--- CORREO SIMULADO ---\nPara: {destino}\nAsunto: {asunto}\n\n{texto}-----------------------")
        return

    msg = EmailMessage()
    msg["From"] = os.environ["EMAIL_FROM"]
    msg["To"] = destino
    msg["Subject"] = asunto
    msg.set_content(texto)

    host = os.environ["SMTP_HOST"]
    puerto = int(os.getenv("SMTP_PORT", "587"))
    usuario, clave = os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"]

    if puerto == 465:
        with smtplib.SMTP_SSL(host, puerto, timeout=30) as s:
            s.login(usuario, clave)
            s.send_message(msg)
    else:
        with smtplib.SMTP(host, puerto, timeout=30) as s:
            s.starttls()
            s.login(usuario, clave)
            s.send_message(msg)