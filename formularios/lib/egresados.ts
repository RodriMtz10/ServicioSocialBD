// Lectura y validación de archivos Excel (.xlsx) con la base de egresados.
//
// No usa librerías externas: un .xlsx es un ZIP con archivos XML, y el navegador ya sabe
// descomprimir (DecompressionStream). Cuando el backend esté listo, basta con reemplazar
// `leerExcel` + `procesarFilas` por una llamada a la API; el resto de la pantalla no cambia.

export type Egresado = { id: number; nombre: string; correo: string; carrera: string };
export type NuevoEgresado = Omit<Egresado, "id">;
export type FilaExcel = { numero: number; celdas: string[] };
export type ErrorFila = { fila: number; motivo: string };
export type ModoImportacion = "reemplazar" | "agregar";

export type ResultadoLectura = {
  validos: NuevoEgresado[];
  errores: ErrorFila[];
  leidas: number; // filas de datos no vacías
  repetidos: number; // correos repetidos dentro del mismo archivo
  sinNombre: number;
  sinCarrera: number;
  encabezados: string[]; // los encabezados tal como vienen en el archivo
  columnas: { nombre: string | null; correo: string | null; carrera: string | null };
  ignoradas: string[];
  sinCorreo: boolean; // no se encontró una columna de correo: no se puede importar
};

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_DESCOMPRIMIDO = 80 * 1024 * 1024;

// ---------------------------------------------------------------------------
// 1. ZIP
// ---------------------------------------------------------------------------

type EntradaZip = { metodo: number; tamComprimido: number; tamReal: number; offset: number };

function leerDirectorioZip(bytes: Uint8Array, vista: DataView): Map<string, EntradaZip> {
  let eocd = -1;
  const limite = Math.max(0, bytes.length - 22 - 65535);
  for (let i = bytes.length - 22; i >= limite; i--) {
    if (vista.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("El archivo no es un Excel (.xlsx) válido.");

  const total = vista.getUint16(eocd + 10, true);
  let pos = vista.getUint32(eocd + 16, true);
  const entradas = new Map<string, EntradaZip>();

  for (let n = 0; n < total; n++) {
    if (pos + 46 > bytes.length || vista.getUint32(pos, true) !== 0x02014b50) {
      throw new Error("El archivo está dañado o no es un Excel (.xlsx) válido.");
    }
    const tamComprimido = vista.getUint32(pos + 20, true);
    const tamReal = vista.getUint32(pos + 24, true);
    const lonNombre = vista.getUint16(pos + 28, true);
    const lonExtra = vista.getUint16(pos + 30, true);
    const lonComentario = vista.getUint16(pos + 32, true);
    const offset = vista.getUint32(pos + 42, true);
    if (tamComprimido === 0xffffffff || tamReal === 0xffffffff || offset === 0xffffffff) {
      throw new Error("El archivo es demasiado grande para leerse en el navegador.");
    }
    const nombre = new TextDecoder().decode(bytes.subarray(pos + 46, pos + 46 + lonNombre));
    entradas.set(nombre, { metodo: vista.getUint16(pos + 10, true), tamComprimido, tamReal, offset });
    pos += 46 + lonNombre + lonExtra + lonComentario;
  }
  return entradas;
}

async function extraerTexto(bytes: Uint8Array, vista: DataView, e: EntradaZip): Promise<string> {
  if (e.tamReal > MAX_DESCOMPRIMIDO) throw new Error("El archivo es demasiado grande.");
  if (e.offset + 30 > bytes.length || vista.getUint32(e.offset, true) !== 0x04034b50) {
    throw new Error("El archivo está dañado.");
  }
  const inicio = e.offset + 30 + vista.getUint16(e.offset + 26, true) + vista.getUint16(e.offset + 28, true);
  const datos = bytes.slice(inicio, inicio + e.tamComprimido);

  if (e.metodo === 0) return new TextDecoder().decode(datos);
  if (e.metodo !== 8) throw new Error("El archivo usa una compresión no soportada.");

  const lector = new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.length;
    if (total > MAX_DESCOMPRIMIDO) {
      await lector.cancel();
      throw new Error("El archivo es demasiado grande.");
    }
    partes.push(value);
  }
  const unido = new Uint8Array(total);
  let cursor = 0;
  for (const parte of partes) {
    unido.set(parte, cursor);
    cursor += parte.length;
  }
  return new TextDecoder().decode(unido);
}

// ---------------------------------------------------------------------------
// 2. XML de Excel (sin DOMParser: así funciona igual en el navegador y en pruebas con Node)
// ---------------------------------------------------------------------------

function caracter(codigo: number): string {
  try {
    return String.fromCodePoint(codigo);
  } catch {
    return "";
  }
}

function decodificar(texto: string): string {
  return texto
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h: string) => caracter(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => caracter(parseInt(d, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_, h: string) => caracter(parseInt(h, 16)))
    .replace(/&amp;/g, "&");
}

function atributo(atributos: string, nombre: string): string | undefined {
  return new RegExp(`(?:^|\\s)${nombre}="([^"]*)"`).exec(atributos)?.[1];
}

/** Junta el contenido de todas las etiquetas <t> (texto con formato incluido), ignorando la fonética. */
function textoDe(xml: string): string {
  const limpio = xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "");
  let salida = "";
  for (const m of limpio.matchAll(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g)) salida += m[1] ?? "";
  return decodificar(salida);
}

function leerTextosCompartidos(xml: string): string[] {
  return [...xml.matchAll(/<si\b[^>]*?(?:\/>|>([\s\S]*?)<\/si>)/g)].map((m) => textoDe(m[1] ?? ""));
}

function indiceColumna(letras: string): number {
  let n = 0;
  for (const ch of letras) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function valorCelda(tipo: string, cuerpo: string, compartidos: string[]): string {
  const v = /<v\b[^>]*?>([\s\S]*?)<\/v>/.exec(cuerpo)?.[1];
  switch (tipo) {
    case "s": {
      const i = Number(v);
      return Number.isInteger(i) ? (compartidos[i] ?? "") : "";
    }
    case "inlineStr":
      return textoDe(cuerpo);
    case "str":
      return v === undefined ? "" : decodificar(v);
    case "b":
      return v === "1" ? "VERDADERO" : "FALSO";
    case "e":
      return "";
    default: {
      if (v === undefined) return "";
      const n = Number(v);
      return Number.isFinite(n) ? String(n) : decodificar(v);
    }
  }
}

function leerHoja(xml: string, compartidos: string[]): FilaExcel[] {
  const filas: FilaExcel[] = [];
  let secuencia = 0;
  for (const fila of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    secuencia++;
    const numero = Number(atributo(fila[1], "r")) || secuencia;
    const dispersas: string[] = [];
    let siguiente = 0;
    for (const c of (fila[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /(?:^|\s)r="([A-Z]+)\d+"/.exec(c[1])?.[1];
      const col = ref ? indiceColumna(ref) : siguiente;
      siguiente = col + 1;
      dispersas[col] = valorCelda(atributo(c[1], "t") ?? "n", c[2] ?? "", compartidos);
    }
    filas.push({ numero, celdas: Array.from(dispersas, (v) => v ?? "") });
  }
  return filas;
}

// ---------------------------------------------------------------------------
// 3. Leer el archivo
// ---------------------------------------------------------------------------

/** Lee la primera hoja visible del Excel y devuelve sus filas como texto. */
export async function leerExcel(archivo: Blob): Promise<{ filas: FilaExcel[] }> {
  if (archivo.size === 0) throw new Error("El archivo está vacío.");
  if (archivo.size > MAX_BYTES) throw new Error("El archivo pesa más de 10 MB. Divídelo en partes más pequeñas.");
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Este navegador no puede leer archivos Excel. Actualízalo e inténtalo de nuevo.");
  }

  const bytes = new Uint8Array(await archivo.arrayBuffer());
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
    throw new Error(
      "Este archivo es un Excel antiguo (.xls) o está protegido con contraseña. Ábrelo en Excel y guárdalo como «Libro de Excel (.xlsx)» sin contraseña.",
    );
  }

  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entradas = leerDirectorioZip(bytes, vista);
  const texto = async (ruta: string) => {
    const e = entradas.get(ruta);
    return e ? extraerTexto(bytes, vista, e) : null;
  };

  const libro = await texto("xl/workbook.xml");
  if (libro === null) throw new Error("El archivo no parece ser un libro de Excel (.xlsx).");

  // Primera hoja visible y su ruta dentro del ZIP
  const hojas = [...libro.matchAll(/<sheet\b([^>]*?)\/?>/g)].map((m) => ({
    rid: atributo(m[1], "r:id"),
    oculta: (atributo(m[1], "state") ?? "visible") !== "visible",
  }));
  const hoja = hojas.find((h) => !h.oculta) ?? hojas[0];
  const rels = (await texto("xl/_rels/workbook.xml.rels")) ?? "";
  let ruta = "xl/worksheets/sheet1.xml";
  for (const m of rels.matchAll(/<Relationship\b([^>]*?)\/?>/g)) {
    if (hoja?.rid && atributo(m[1], "Id") === hoja.rid) {
      const destino = atributo(m[1], "Target") ?? "";
      ruta = destino.startsWith("/") ? destino.slice(1) : `xl/${destino}`;
    }
  }

  const xmlHoja = (await texto(ruta)) ?? (await texto("xl/worksheets/sheet1.xml"));
  if (xmlHoja === null) throw new Error("No se encontró ninguna hoja con datos en el archivo.");

  const compartidos = leerTextosCompartidos((await texto("xl/sharedStrings.xml")) ?? "");
  const filas = leerHoja(xmlHoja, compartidos).filter((f) => f.celdas.some((c) => c.trim() !== ""));
  if (filas.length === 0) throw new Error("La primera hoja del archivo está vacía.");
  return { filas };
}

// ---------------------------------------------------------------------------
// 4. Validar y convertir filas en egresados
// ---------------------------------------------------------------------------

function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const ES_CORREO = (h: string) => /\b(correo|email|mail)\b/.test(h) || h === "e mail";
const ES_NOMBRE = (h: string) => /^(nombre|nombres|nombre completo|egresado|alumno|nombre del egresado)$/.test(h) || h.startsWith("nombre");
const ES_CARRERA = (h: string) => /^(carrera|programa|programa educativo|licenciatura|ingenieria)$/.test(h) || h.includes("carrera");

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function procesarFilas(filas: FilaExcel[]): ResultadoLectura {
  // La fila de encabezados es la primera (entre las primeras 10) que tenga una columna de correo.
  let iEnc = filas.slice(0, 10).findIndex((f) => f.celdas.some((c) => ES_CORREO(normalizar(c))));
  const sinCorreo = iEnc < 0;
  if (iEnc < 0) iEnc = 0;

  const encabezados = (filas[iEnc]?.celdas ?? []).map((c) => c.trim());
  const normalizados = encabezados.map(normalizar);
  const buscar = (pred: (h: string) => boolean, excluir: number[]) =>
    normalizados.findIndex((h, i) => h !== "" && !excluir.includes(i) && pred(h));

  const iCorreo = sinCorreo ? -1 : buscar(ES_CORREO, []);
  const iNombre = buscar(ES_NOMBRE, [iCorreo]);
  const iCarrera = buscar(ES_CARRERA, [iCorreo, iNombre]);

  const usadas = [iCorreo, iNombre, iCarrera];
  const ignoradas = encabezados.filter((h, i) => h !== "" && !usadas.includes(i));

  const base: ResultadoLectura = {
    validos: [],
    errores: [],
    leidas: 0,
    repetidos: 0,
    sinNombre: 0,
    sinCarrera: 0,
    encabezados: encabezados.filter((h) => h !== ""),
    columnas: {
      nombre: iNombre >= 0 ? encabezados[iNombre] : null,
      correo: iCorreo >= 0 ? encabezados[iCorreo] : null,
      carrera: iCarrera >= 0 ? encabezados[iCarrera] : null,
    },
    ignoradas,
    sinCorreo,
  };
  if (sinCorreo) return base;

  const vistos = new Set<string>();
  for (const fila of filas.slice(iEnc + 1)) {
    base.leidas++;
    const correo = (fila.celdas[iCorreo] ?? "").trim().toLowerCase();
    const nombre = iNombre >= 0 ? (fila.celdas[iNombre] ?? "").replace(/\s+/g, " ").trim() : "";
    const carrera = iCarrera >= 0 ? (fila.celdas[iCarrera] ?? "").replace(/\s+/g, " ").trim() : "";

    if (!correo) {
      base.errores.push({ fila: fila.numero, motivo: "Falta el correo" });
    } else if (!REGEX_CORREO.test(correo)) {
      base.errores.push({ fila: fila.numero, motivo: `Correo inválido: «${correo}»` });
    } else if (vistos.has(correo)) {
      base.repetidos++;
    } else {
      vistos.add(correo);
      if (!nombre) base.sinNombre++;
      if (!carrera) base.sinCarrera++;
      base.validos.push({ nombre, correo, carrera });
    }
  }
  return base;
}

// ---------------------------------------------------------------------------
// 5. Combinar con la base existente
// ---------------------------------------------------------------------------

export function combinar(
  actual: Egresado[],
  nuevos: NuevoEgresado[],
  modo: ModoImportacion,
): { lista: Egresado[]; nuevos: number; actualizados: number } {
  if (modo === "reemplazar") {
    return { lista: nuevos.map((e, i) => ({ id: i + 1, ...e })), nuevos: nuevos.length, actualizados: 0 };
  }

  const lista = actual.map((e) => ({ ...e }));
  const porCorreo = new Map(lista.map((e) => [e.correo, e]));
  let siguienteId = lista.reduce((max, e) => Math.max(max, e.id), 0) + 1;
  let agregados = 0;
  let actualizados = 0;

  for (const n of nuevos) {
    const existente = porCorreo.get(n.correo);
    if (!existente) {
      const creado = { id: siguienteId++, ...n };
      lista.push(creado);
      porCorreo.set(n.correo, creado);
      agregados++;
      continue;
    }
    let cambio = false;
    if (n.nombre && n.nombre !== existente.nombre) {
      existente.nombre = n.nombre;
      cambio = true;
    }
    if (n.carrera && n.carrera !== existente.carrera) {
      existente.carrera = n.carrera;
      cambio = true;
    }
    if (cambio) actualizados++;
  }
  return { lista, nuevos: agregados, actualizados };
}

export function resumenCarreras(lista: { carrera: string }[]): { carrera: string; total: number }[] {
  const conteo = new Map<string, number>();
  for (const e of lista) {
    const c = e.carrera || "Sin carrera";
    conteo.set(c, (conteo.get(c) ?? 0) + 1);
  }
  return [...conteo.entries()].map(([carrera, total]) => ({ carrera, total })).sort((a, b) => b.total - a.total);
}
