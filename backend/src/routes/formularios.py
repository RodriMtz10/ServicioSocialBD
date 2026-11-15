from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, HttpUrl
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.db.database import get_db
from src.db.models import Formulario
from src.services.seguridad import admin_actual

# La dependencia a nivel de router protege TODAS las rutas de este archivo
router = APIRouter(
    prefix="/formularios",
    tags=["formularios"],
    dependencies=[Depends(admin_actual)],
)

Estado = Literal["borrador", "activa", "cerrada", "archivada"]


class FormularioIn(BaseModel):
    nombre: str = Field(min_length=1, max_length=255)
    url: HttpUrl
    libro_excel_id: str | None = None
    columna_carrera: str | None = None
    prellenar_correo: bool = False


class EstadoIn(BaseModel):
    estado: Estado


class FormularioOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nombre: str
    url: str
    libro_excel_id: str | None
    columna_carrera: str | None
    prellenar_correo: bool
    estado: str
    creado_en: datetime


def _obtener(db: Session, formulario_id: int) -> Formulario:
    form = db.get(Formulario, formulario_id)
    if form is None:
        raise HTTPException(status_code=404, detail="Formulario no encontrado")
    return form


@router.post("", response_model=FormularioOut, status_code=201)
def registrar(datos: FormularioIn, db: Session = Depends(get_db)):
    form = Formulario(
        nombre=datos.nombre.strip(),
        url=str(datos.url),
        libro_excel_id=datos.libro_excel_id,
        columna_carrera=datos.columna_carrera,
        prellenar_correo=datos.prellenar_correo,
    )
    db.add(form)
    db.commit()
    db.refresh(form)
    return form


@router.get("", response_model=list[FormularioOut])
def listar(
    estado: Estado | None = None,
    incluir_archivadas: bool = False,
    db: Session = Depends(get_db),
):
    consulta = select(Formulario).order_by(Formulario.creado_en.desc())
    if estado:
        consulta = consulta.where(Formulario.estado == estado)
    elif not incluir_archivadas:
        consulta = consulta.where(Formulario.estado != "archivada")
    return list(db.scalars(consulta))


@router.get("/{formulario_id}", response_model=FormularioOut)
def detalle(formulario_id: int, db: Session = Depends(get_db)):
    return _obtener(db, formulario_id)


@router.patch("/{formulario_id}/estado", response_model=FormularioOut)
def cambiar_estado(formulario_id: int, datos: EstadoIn, db: Session = Depends(get_db)):
    form = _obtener(db, formulario_id)

    # Solo un formulario activo a la vez
    if datos.estado == "activa":
        otra = db.scalar(
            select(Formulario).where(Formulario.estado == "activa", Formulario.id != form.id)
        )
        if otra:
            raise HTTPException(
                status_code=409,
                detail=f"Ya hay un formulario activo: '{otra.nombre}'. Ciérralo antes de activar otro.",
            )

    form.estado = datos.estado
    db.commit()
    db.refresh(form)
    return form