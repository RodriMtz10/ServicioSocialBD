import os
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from src.db.database import get_db
from src.db.models import Administrador

load_dotenv()

JWT_SECRET = os.getenv("JWT_SECRET")
if not JWT_SECRET:
    raise RuntimeError("Falta JWT_SECRET en el archivo .env")

ALGORITMO = "HS256"
HORAS_VALIDEZ = 8

_hasher = PasswordHash.recommended()
bearer = HTTPBearer()


def hashear_password(password: str) -> str:
    return _hasher.hash(password)


def verificar_password(password: str, password_hash: str) -> bool:
    return _hasher.verify(password, password_hash)


def crear_token(admin_id: int) -> str:
    expira = datetime.now(timezone.utc) + timedelta(hours=HORAS_VALIDEZ)
    return jwt.encode({"sub": str(admin_id), "exp": expira}, JWT_SECRET, algorithm=ALGORITMO)


def admin_actual(
    cred: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> Administrador:
    """Dependencia para proteger rutas: exige un token válido."""
    try:
        payload = jwt.decode(cred.credentials, JWT_SECRET, algorithms=[ALGORITMO])
        admin_id = int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    admin = db.get(Administrador, admin_id)
    if admin is None:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")
    return admin