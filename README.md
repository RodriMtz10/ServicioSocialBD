# ServicioSocialBD

Sistema de seguimiento de egresados con frontend en Next.js, API en FastAPI y persistencia en SQLite.

## Estructura

- `backend/`: API REST, autenticación JWT, modelos SQLAlchemy, importación de Excel, envíos y métricas.
- `formularios/`: interfaz web en Next.js y TypeScript/React.
- `backend/dev.db`: base SQLite de desarrollo (se conserva si ya existe).

## Requisitos

- Python 3.11 o superior.
- Node.js 20.9 o superior y npm.

## 1. Configurar y arrancar el backend

En Windows, abre PowerShell:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Abre `backend/.env` y configura al menos:

```env
DATABASE_URL=sqlite:///./dev.db
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
JWT_SECRET=PEGA_AQUI_UN_SECRETO_LARGO_ALEATORIO
EMAIL_MODE=consola
```

Puedes generar el secreto JWT con:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Crea el primer administrador (la contraseña se solicita de forma interactiva):

```powershell
python -m src.scripts.crear_admin
```

Inicia la API:

```powershell
uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

La documentación interactiva de la API estará en `http://127.0.0.1:8000/docs` y el indicador de salud en `http://127.0.0.1:8000/salud`.

## 2. Configurar y arrancar el frontend

Abre otra terminal:

```powershell
cd formularios
npm install
Copy-Item .env.local.example .env.local
npm run dev
```

Abre `http://localhost:3000` en el navegador e inicia sesión con el administrador creado en el paso anterior.

En `formularios/.env.local`, `NEXT_PUBLIC_API_URL` debe apuntar al backend. Para desarrollo local en la misma computadora:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Si abres el frontend desde otro dispositivo de la red local, sustituye `127.0.0.1` por la IP local de la computadora donde corre FastAPI y agrega el origen del frontend a `CORS_ORIGINS` en `backend/.env`.

## Funcionalidades conectadas

- Login y verificación de sesión mediante JWT.
- Base de egresados consultada y almacenada en SQLite, no en `localStorage`.
- Importación de `.xlsx` con vista previa, validación de correo, nombre y carrera.
- Importación en modo **Agregar y actualizar** o **Reemplazar**. Reemplazar retira de la lista vigente a los usuarios anteriores, pero conserva sus registros históricos y envíos.
- Registro, consulta, activación, cierre y archivo de formularios.
- Envíos de correo, reanudación de pendientes y consulta del estado por destinatario.
- Sincronización de respuestas desde el Excel exportado por Microsoft Forms, métricas y exportación CSV.

## Envío de correos

Por seguridad, el modo inicial es `EMAIL_MODE=consola`: el backend simula los correos y los imprime en la terminal; **no envía mensajes reales**.

Para enviar correos reales, configura `EMAIL_MODE=smtp`, `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` y `SMTP_PASSWORD` en `backend/.env`. Haz primero una prueba con una dirección controlada. No actives envíos masivos hasta comprobar la configuración.

Si marcas **Prellenar el enlace con el correo**, el enlace de Microsoft Forms debe contener el marcador `CORREO_USUARIO` en la URL obtenida con la opción de respuestas rellenadas. Si no lo tienes, desactiva esa casilla.

## Comprobaciones

Desde `formularios/`:

```powershell
npm run lint
npm run build
```

Desde `backend/`, con el entorno virtual activado:

```powershell
python -m compileall src
```

## Seguridad y archivos locales

- No compartas `backend/.env` ni `formularios/.env.local` si contienen credenciales o claves.
- Los archivos `.env` y los entornos virtuales/dependencias no se incluyen en el ZIP distribuible. Se proporcionan archivos `.env.example` para reconstruir la configuración.
- Cambia `JWT_SECRET` antes de usar el sistema fuera de desarrollo.

## Importación del padrón y filtros por carrera

- La importación del padrón de alumnos únicamente conserva `nombre`, `correo` y `carrera`. Las demás columnas del Excel se ignoran y no se almacenan.
- Para clasificar las respuestas, el sistema busca el correo de cada respuesta en el padrón de alumnos. Si encuentra coincidencia, utiliza la carrera del padrón; si no, conserva la carrera capturada en Microsoft Forms.
- El filtro por carrera de la pestaña **Resultados** aplica a los indicadores y al CSV exportado. La opción **Todas** quita el filtro.
- Para que una respuesta se pueda asociar con el padrón, el Excel de respuestas debe incluir una columna de correo válida.
