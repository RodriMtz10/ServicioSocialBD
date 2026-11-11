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

export async function api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const res = await fetch(`${urlApi()}${ruta}`, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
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
    throw new Error(typeof error.detail === "string" ? error.detail : "Error en la petición");
  }
  return res.json();
}
