import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.routes import auth, envios, formularios, respuestas, usuarios

load_dotenv()

app = FastAPI(title="Formularios API")

from src.routes import auth
app.include_router(auth.router)
app.include_router(envios.router)
app.include_router(formularios.router)
app.include_router(respuestas.router)
app.include_router(usuarios.router)
from src.db.database import Base, engine
from src.db import models  # importa los modelos para que SQLAlchemy los conozca

Base.metadata.create_all(bind=engine)

origenes = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origenes,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/salud")
def salud():
    return {"estado": "ok"}