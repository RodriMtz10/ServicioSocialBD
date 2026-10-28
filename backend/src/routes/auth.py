from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from src.db.database import get_db
from src.db.models import Administrador
from src.services.seguridad import admin_actual, crear_token, verificar_password

router = APIRouter(prefix="/auth", tags=["auth"])


class LoginIn(BaseModel):
    correo: str
    password: str


@router.post("/login")
def login(datos: LoginIn, db: Session = Depends(get_db)):
    admin = db.scalar(select(Administrador).where(Administrador.correo == datos.correo))
    if admin is None or not verificar_password(datos.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    return {"access_token": crear_token(admin.id), "token_type": "bearer"}


@router.get("/yo")
def yo(admin=Depends(admin_actual)):
    return {"id": admin.id, "correo": admin.correo}