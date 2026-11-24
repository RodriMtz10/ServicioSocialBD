import { api, descargar } from "@/lib/api";

/* ============================================================
   Tipos: reflejan exactamente lo que devuelve el backend
   ============================================================ */

export type Estado = "borrador" | "activa" | "cerrada" | "archivada";

export interface Formulario {
  id: number;
  nombre: string;
  url: string;
  libro_excel_id: string | null;
  columna_carrera: string | null;
  prellenar_correo: boolean;
  estado: Estado;
  creado_en: string;
}

export interface NuevoFormulario {
  nombre: string;
  url: string;
  libro_excel_id?: string | null;
  columna_carrera?: string | null;
  prellenar_correo?: boolean;
}

export interface ImportacionUsuarios {
  guardado: boolean; // false = solo vista previa
  filas_leidas: number;
  validos: number;
  lista_actual: number;
  nuevos: number;
  ya_existian: number;
  actualizados: number;
  sin_nombre: number;
  duplicados_en_archivo: number;
  omitidos_sin_correo_valido: number;
  vista_previa: { correo: string; nombre: string | null; carrera?: string | null }[];
}

export interface Usuario {
  id: number;
  nombre: string | null;
  correo: string;
  carrera: string | null;
  lote: number;
}

export interface ResumenUsuarios {
  total_guardados: number;
  lista_actual: number;
  sin_nombre: number;
}

export interface LanzamientoEnvio {
  encolados: number;
  ya_existian: number;
  lista_actual: number;
  modo: "smtp" | "consola";
}

export interface DetalleEnvio {
  id: number; nombre: string | null; correo: string; carrera: string | null;
  estado_envio: "sin_enviar" | "pendiente" | "enviado" | "fallido";
  enviado_en: string | null; respondio: boolean;
}

export interface ResumenEnvios {
  total: number;
  pendientes: number;
  enviados: number;
  fallidos: number;
  en_proceso: boolean;
  ultimos_errores: { correo: string; error: string | null }[];
}

export interface ImportacionRespuestas {
  guardado: boolean;
  filas_leidas: number;
  nuevas: number;
  actualizadas: number;
  omitidas_sin_id: number;
  vinculadas_a_usuarios: number;
  columna_correo_detectada: string | null;
  columna_carrera_detectada: string | null;
  carreras_en_respuestas: { carrera: string; total: number }[];
  advertencias: string[];
  vista_previa: { id_externo: string; fecha: string | null; correo: string | null; carrera: string | null }[];
  encabezados: string[];
}

interface PreguntaBase {
  pregunta: string;
  respondidas: number;
}
export interface PreguntaEscala extends PreguntaBase {
  tipo: "escala";
  promedio: number;
  distribucion: Record<string, number>; // { "1": n, ..., "5": n }
}
export interface OpcionConteo {
  opcion: string;
  total: number;
  porcentaje: number;
}
export interface PreguntaOpciones extends PreguntaBase {
  tipo: "opcion" | "multiple";
  opciones: OpcionConteo[];
}
export interface PreguntaTexto extends PreguntaBase {
  tipo: "texto";
  total: number;
  muestras: string[];
}
export type Pregunta = PreguntaEscala | PreguntaOpciones | PreguntaTexto;

export interface Metricas {
  formulario: { id: number; nombre: string; estado: Estado };
  carreras_seleccionadas: string[];
  kpis: {
    respuestas: number;
    entregados: number;
    respondidos: number;
    tasa_respuesta: number | null; // fracción: 0.75 = 75 %. null cuando hay filtro de carrera
    por_responder: number | null;
  };
  por_carrera: { carrera: string; respuestas: number; porcentaje: number }[];
  por_dia: { fecha: string; respuestas: number }[];
  preguntas: Pregunta[];
  carreras_disponibles: string[];
  sin_vincular: number;
  avisos: string[];
}

/* ============================================================
   Utilidades
   ============================================================ */

function conArchivo(archivo: File): FormData {
  const datos = new FormData();
  datos.append("archivo", archivo); // el backend espera exactamente este nombre de campo
  return datos;
}

/** ?carreras=A&carreras=B  (vacío si no hay filtro) */
function consultaCarreras(carreras: string[]): string {
  const params = new URLSearchParams();
  carreras.forEach((c) => params.append("carreras", c));
  const texto = params.toString();
  return texto ? `?${texto}` : "";
}

/* ============================================================
   Pantalla: Base de datos de egresados
   ============================================================ */

/** confirmar=false → vista previa; confirmar=true → guarda y la lista pasa a ser la vigente. */
export const importarUsuarios = (archivo: File, confirmar: boolean, modo: "agregar" | "reemplazar" = "agregar") =>
  api<ImportacionUsuarios>(`/usuarios/importar?confirmar=${confirmar}&modo=${modo}`, {
    method: "POST",
    body: conArchivo(archivo),
  });

export const resumenUsuarios = () => api<ResumenUsuarios>("/usuarios/resumen");
export const listarUsuarios = () => api<Usuario[]>("/usuarios");
export const vaciarUsuarios = () => api<{ guardado: boolean; lista_actual: number }>("/usuarios/vaciar", { method: "POST" });

/* ============================================================
   Pantalla: Formularios
   ============================================================ */

export const listarFormularios = (incluirArchivadas = false) =>
  api<Formulario[]>(`/formularios${incluirArchivadas ? "?incluir_archivadas=true" : ""}`);

export const registrarFormulario = (datos: NuevoFormulario) =>
  api<Formulario>("/formularios", { method: "POST", body: JSON.stringify(datos) });

export const cambiarEstado = (id: number, estado: Estado) =>
  api<Formulario>(`/formularios/${id}/estado`, { method: "PATCH", body: JSON.stringify({ estado }) });

/* ============================================================
   Pantalla: Envíos
   ============================================================ */

export const enviarPrueba = (id: number, correo: string) =>
  api<{ enviado_a: string; modo: "smtp" | "consola" }>(`/formularios/${id}/envios/prueba`, {
    method: "POST",
    body: JSON.stringify({ correo }),
  });

/** Crea los envíos de la lista vigente y empieza a mandarlos en segundo plano. */
export const lanzarEnvio = (id: number) =>
  api<LanzamientoEnvio>(`/formularios/${id}/envios`, { method: "POST" });

/** Reanuda pendientes (por ejemplo si el servidor se reinició); opcionalmente reintenta los fallidos. */
export const continuarEnvio = (id: number, incluirFallidos = false) =>
  api<{ pendientes: number }>(`/formularios/${id}/envios/continuar?incluir_fallidos=${incluirFallidos}`, {
    method: "POST",
  });

/** Consultarlo cada pocos segundos mientras `en_proceso` sea true. */
export const resumenEnvios = (id: number) => api<ResumenEnvios>(`/formularios/${id}/envios/resumen`);
export const detalleEnvios = (id: number) => api<DetalleEnvio[]>(`/formularios/${id}/envios/detalle`);

/* ============================================================
   Pantalla: Resultados
   ============================================================ */

/** "Sincronizar ahora": se sube el Excel de resultados que exporta Microsoft Forms. */
export const importarRespuestas = (id: number, archivo: File, confirmar: boolean) =>
  api<ImportacionRespuestas>(`/formularios/${id}/respuestas/importar?confirmar=${confirmar}`, {
    method: "POST",
    body: conArchivo(archivo),
  });

export const obtenerMetricas = (id: number, carreras: string[] = []) =>
  api<Metricas>(`/formularios/${id}/metricas${consultaCarreras(carreras)}`);

export const exportarCsv = (id: number, carreras: string[] = []) =>
  descargar(`/formularios/${id}/respuestas/exportar${consultaCarreras(carreras)}`, `respuestas_formulario_${id}.csv`);