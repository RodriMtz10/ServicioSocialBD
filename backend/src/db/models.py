from datetime import datetime
from sqlalchemy import JSON, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from src.db.database import Base


class Administrador(Base):
    __tablename__ = "administradores"
    id: Mapped[int] = mapped_column(primary_key=True)
    correo: Mapped[str] = mapped_column(String(255), unique=True)
    password_hash: Mapped[str] = mapped_column(String(255))


class Usuario(Base):
    """Las personas a las que se les envía la encuesta."""
    __tablename__ = "usuarios"
    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str | None] = mapped_column(String(255))
    correo: Mapped[str] = mapped_column(String(255), unique=True)
    carrera: Mapped[str | None] = mapped_column(String(120))  # opcional
    lote: Mapped[int] = mapped_column(default=0)  # número del último Excel en el que apareció

class Formulario(Base):
    __tablename__ = "formularios"
    id: Mapped[int] = mapped_column(primary_key=True)
    nombre: Mapped[str] = mapped_column(String(255))
    url: Mapped[str] = mapped_column(String(1000))
    libro_excel_id: Mapped[str | None] = mapped_column(String(255))  # para Microsoft Graph
    columna_carrera: Mapped[str | None] = mapped_column(String(255))
    estado: Mapped[str] = mapped_column(String(20), default="borrador")
    creado_en: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    prellenar_correo: Mapped[bool] = mapped_column(default=False)


class Envio(Base):
    __tablename__ = "envios"
    __table_args__ = (UniqueConstraint("formulario_id", "usuario_id"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    formulario_id: Mapped[int] = mapped_column(ForeignKey("formularios.id"))
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"))
    estado: Mapped[str] = mapped_column(String(20), default="pendiente")
    error: Mapped[str | None] = mapped_column(String(500))
    enviado_en: Mapped[datetime | None]


class Respuesta(Base):
    __tablename__ = "respuestas"
    __table_args__ = (UniqueConstraint("formulario_id", "id_externo"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    formulario_id: Mapped[int] = mapped_column(ForeignKey("formularios.id"))
    id_externo: Mapped[str] = mapped_column(String(255))  # para no duplicar al sincronizar
    fecha: Mapped[datetime | None]
    carrera: Mapped[str | None] = mapped_column(String(120), index=True)
    datos: Mapped[dict] = mapped_column(JSON)
    correo: Mapped[str | None] = mapped_column(String(255), index=True)