import getpass
from sqlalchemy import select

from src.db import models
from src.db.database import Base, SessionLocal, engine
from src.services.seguridad import hashear_password


def main():
    Base.metadata.create_all(bind=engine)
    correo = input("Correo del administrador: ").strip()
    password = getpass.getpass("Contraseña: ")

    with SessionLocal() as db:
        existe = db.scalar(select(models.Administrador).where(models.Administrador.correo == correo))
        if existe:
            print("Ya existe un administrador con ese correo.")
            return
        db.add(models.Administrador(correo=correo, password_hash=hashear_password(password)))
        db.commit()
    print("Administrador creado.")


if __name__ == "__main__":
    main()