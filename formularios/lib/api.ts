// Si no se define NEXT_PUBLIC_API_URL, el backend se busca en la misma dirección por la que
// se abrió el front (localhost, 192.168.x.x…) en el puerto 8000.
function urlApi() {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== "undefined") return `${window.location.protocol}//${window.location.hostname}:8000`;
  return "http://127.0.0.1:8000";
}

/** Borra el token guardado y regresa al login. */
export function cerrarSesion() {
  localStorage.removeItem("token");
  window.location.replace("/login");
}

function mensajeError(detail: unknown): string {
  if (typeof detail === "string") return detail;
  // Los errores de validación (422) llegan como lista: [{ msg: "...", loc: [...] }]
  if (Array.isArray(detail)) return detail.map((d) => d?.msg ?? "Dato inválido").join(". ");
  return "Error en la petición";
}

async function pedir(ruta: string, opciones: RequestInit = {}): Promise<Response> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  // Al subir un archivo (FormData) el navegador pone él mismo el Content-Type con su "boundary".
  // Si se fuerza application/json, el servidor no puede leer el archivo.
  const esArchivo = typeof FormData !== "undefined" && opciones.body instanceof FormData;

  const res = await fetch(`${urlApi()}${ruta}`, {
    ...opciones,
    headers: {
      ...(esArchivo ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opciones.headers,
    },
  });

  if (!res.ok) {
    // Token vencido o inválido en una ruta protegida: se cierra la sesión.
    // (El login queda fuera: ahí un 401 solo significa credenciales incorrectas.)
    if (res.status === 401 && token && ruta !== "/auth/login") {
      cerrarSesion();
      throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
    }
    const error = await res.json().catch(() => ({}));
    throw new Error(mensajeError(error.detail));
  }
  return res;
}

export async function api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const res = await pedir(ruta, opciones);
  return res.json();
}

/** Descarga un archivo (por ejemplo el CSV) mandando el token, algo que un enlace normal no puede hacer. */
export async function descargar(ruta: string, nombreArchivo: string): Promise<void> {
  const res = await pedir(ruta);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  a.click();
  URL.revokeObjectURL(url);
}