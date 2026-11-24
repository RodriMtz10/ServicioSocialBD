import os
import threading
import time
from datetime import datetime, timezone

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from src.db.database import SessionLocal, get_db
from src.db.models import Envio, Formulario, Respuesta, Usuario
from src.services.correos import (
    enviar_correo,
    modo_real,
    redactar,
    validar_formulario,
    verificar_configuracion,
)
from src.services.seguridad import admin_actual

router = APIRouter(
    prefix="/formularios/{formulario_id}/envios",
    tags=["envios"],
    dependencies=[Depends(admin_actual)],
)

_en_proceso: set[int] = set()
_candado = threading.Lock()


class PruebaIn(BaseModel):
    correo: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _formulario(db: Session, formulario_id: int) -> Formulario:
    form = db.get(Formulario, formulario_id)
    if form is None:
        raise HTTPException(404, "Formulario no encontrado")
    return form


def _formulario_activo(db: Session, formulario_id: int) -> Formulario:
    form = _formulario(db, formulario_id)
    if form.estado != "activa":
        raise HTTPException(409, "Solo se puede enviar un formulario con estado 'activa'")
    validar_formulario(form)
    return form


def procesar_pendientes(formulario_id: int) -> None:
    """Corre en segundo plano: envía los pendientes uno por uno."""
    with _candado:
        if formulario_id in _en_proceso:
            return  # ya hay un envío corriendo para este formulario
        _en_proceso.add(formulario_id)

    pausa = float(os.getenv("ENVIO_PAUSA_SEGUNDOS", "0.5"))
    try:
        with SessionLocal() as db:
            form = db.get(Formulario, formulario_id)
            lote_actual = db.scalar(select(func.max(Usuario.lote))) or 0
            ids = list(db.scalars(
                select(Envio.id)
                .join(Usuario, Usuario.id == Envio.usuario_id)
                .where(
                    Envio.formulario_id == formulario_id,
                    Envio.estado == "pendiente",
                    Usuario.lote == lote_actual if lote_actual else Usuario.id == -1,
                )
                .order_by(Envio.id)
            ))
            for envio_id in ids:
                db.refresh(form)
                if form.estado != "activa":
                    break  # si cierran o archivan el formulario, se detiene

                envio = db.get(Envio, envio_id)
                if envio is None or envio.estado != "pendiente":
                    continue
                usuario = db.get(Usuario, envio.usuario_id)
                try:
                    asunto, cuerpo = redactar(form, usuario.nombre, usuario.correo)
                    enviar_correo(usuario.correo, asunto, cuerpo)

                    if modo_real():
                        # Solo SMTP cuenta como correo enviado.
                        envio.estado = "enviado"
                        envio.enviado_en = datetime.now(timezone.utc).replace(tzinfo=None)
                    else:
                        # La consola solamente simula el envío.
                        envio.estado = "simulado"
                        envio.enviado_en = None

                    envio.error = None
                except Exception as e:
                    envio.estado = "fallido"
                    envio.error = str(e)[:500]
                db.commit()
                if modo_real():
                    time.sleep(pausa)
    finally:
        with _candado:
            _en_proceso.discard(formulario_id)


@router.post("", status_code=202)
def lanzar(
    formulario_id: int,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Crea un envío por cada correo de la base (sin repetir) y empieza a mandarlos en segundo plano."""
    verificar_configuracion()
    _formulario_activo(db, formulario_id)

    lote = db.scalar(select(func.max(Usuario.lote)))
    if lote is None:
        raise HTTPException(400, "No hay correos a quienes enviar. Importa el Excel primero")
    usuarios = list(db.scalars(select(Usuario).where(Usuario.lote == lote)))

    ya = set(db.scalars(select(Envio.usuario_id).where(Envio.formulario_id == formulario_id)))
    nuevos = [Envio(formulario_id=formulario_id, usuario_id=u.id) for u in usuarios if u.id not in ya]
    db.add_all(nuevos)
    db.commit()

    background.add_task(procesar_pendientes, formulario_id)
    return {"encolados": len(nuevos), "ya_existian": len(usuarios) - len(nuevos), "lista_actual": len(usuarios), "modo": "smtp" if modo_real() else "consola"}


@router.post("/continuar", status_code=202)
def continuar(
    formulario_id: int,
    background: BackgroundTasks,
    incluir_fallidos: bool = False,
    db: Session = Depends(get_db),
):
    """Reanuda los pendientes (útil si el servidor se reinició) y, opcionalmente, reintenta los fallidos."""
    verificar_configuracion()
    _formulario_activo(db, formulario_id)

    if incluir_fallidos:
        db.execute(
            update(Envio)
            .where(Envio.formulario_id == formulario_id, Envio.estado == "fallido")
            .values(estado="pendiente", error=None)
        )
        db.commit()

    lote = db.scalar(select(func.max(Usuario.lote))) or 0
    pendientes = db.scalar(
        select(func.count()).select_from(Envio)
        .join(Usuario, Usuario.id == Envio.usuario_id)
        .where(
            Envio.formulario_id == formulario_id,
            Envio.estado == "pendiente",
            Usuario.lote == lote if lote else Usuario.id == -1,
        )
    )
    background.add_task(procesar_pendientes, formulario_id)
    return {"pendientes": pendientes}


@router.get("/resumen")
def resumen(formulario_id: int, db: Session = Depends(get_db)):
    _formulario(db, formulario_id)
    lote = db.scalar(select(func.max(Usuario.lote))) or 0
    filas = db.execute(
        select(Envio.estado, func.count())
        .join(Usuario, Usuario.id == Envio.usuario_id)
        .where(Envio.formulario_id == formulario_id, Usuario.lote == lote if lote else Usuario.id == -1)
        .group_by(Envio.estado)
    ).all()
    conteo = {estado: n for estado, n in filas}
    errores = db.execute(
        select(Usuario.correo, Envio.error)
        .join(Usuario, Usuario.id == Envio.usuario_id)
        .where(
            Envio.formulario_id == formulario_id,
            Envio.estado == "fallido",
            Usuario.lote == lote if lote else Usuario.id == -1,
        )
        .limit(10)
    ).all()
    return {
        "total": sum(conteo.values()),
        "pendientes": conteo.get("pendiente", 0),
        "enviados": conteo.get("enviado", 0),
        "fallidos": conteo.get("fallido", 0),
        "en_proceso": formulario_id in _en_proceso,
        "ultimos_errores": [{"correo": c, "error": e} for c, e in errores],
    }


@router.post("/prueba")
def prueba(formulario_id: int, datos: PruebaIn, db: Session = Depends(get_db)):
    """Manda UN correo de prueba a la dirección indicada, sin guardar nada."""
    verificar_configuracion()
    form = _formulario(db, formulario_id)
    validar_formulario(form)
    asunto, cuerpo = redactar(form, None, datos.correo)
    try:
        enviar_correo(datos.correo, "[PRUEBA] " + asunto, cuerpo)
    except Exception as e:
        raise HTTPException(502, f"No se pudo enviar: {e}")
    return {"enviado_a": datos.correo, "modo": "smtp" if modo_real() else "consola"}

@router.get("/detalle")
def detalle_envios(formulario_id: int, db: Session = Depends(get_db)):
    """Estado de envío y respuesta por destinatario de la lista vigente."""
    form = _formulario(db, formulario_id)
    lote = db.scalar(select(func.max(Usuario.lote))) or 0
    consulta = (
        select(Usuario.id, Usuario.nombre, Usuario.correo, Usuario.carrera, Envio.estado, Envio.enviado_en)
        .outerjoin(Envio, (Envio.usuario_id == Usuario.id) & (Envio.formulario_id == formulario_id))
        .where(Usuario.lote == lote if lote else Usuario.id == -1)
        .order_by(Usuario.nombre, Usuario.correo)
    )
    filas = db.execute(consulta).all()
    correos_respondidos = set(db.scalars(
        select(Respuesta.correo).where(Respuesta.formulario_id == formulario_id, Respuesta.correo.is_not(None))
    ))
    return [
        {
            "id": uid, "nombre": nombre, "correo": correo, "carrera": carrera,
            "estado_envio": estado or "sin_enviar",
            "enviado_en": enviado.isoformat() if enviado else None,
            "respondio": correo in correos_respondidos,
        }
        for uid, nombre, correo, carrera, estado, enviado in filas
    ]
