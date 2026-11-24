'use client';

import { useMemo, useRef, useState } from 'react';
import { combinar, leerExcel, procesarFilas, resumenCarreras } from '@/lib/egresados';
import { useEgresados } from '../datos';
import Paginador from './paginador';

const POR_PAGINA = 8;
const num = (n) => n.toLocaleString('es-MX');
const fecha = (iso) => {
  try {
    return new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return '';
  }
};

function Dato({ etiqueta, valor, tono = 'slate' }) {
  const tonos = { slate: 'text-slate-900', verde: 'text-emerald-700', ambar: 'text-amber-700', rojo: 'text-rose-700' };
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{etiqueta}</p>
      <p className={`text-2xl font-extrabold mt-0.5 ${tonos[tono]}`}>{valor}</p>
    </div>
  );
}

function VistaPrevia({ resultado: r, archivo, modo, onModo, simulacion, hayBase, totalBase, onConfirmar, onCancelar }) {
  const carreras = resumenCarreras(r.validos);
  const columnas = [
    ['Nombre', r.columnas.nombre, 'opcional'],
    ['Correo', r.columnas.correo, 'obligatoria'],
    ['Carrera', r.columnas.carrera, 'recomendada para filtrar'],
  ];
  const puedeImportar = !r.sinCorreo && r.validos.length > 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden anim-entrada">
      <div className="px-5 py-4 border-b border-slate-100">
        <h3 className="font-bold text-slate-900 text-sm">Vista previa de la importación</h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Archivo: <b className="text-slate-700">{archivo}</b> · Aún no se guardó nada: revisa y confirma.
        </p>
      </div>

      <div className="p-5 space-y-5">
        {r.sinCorreo ? (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <p className="font-bold">No encontré la columna de correo.</p>
            <p className="mt-1">
              La primera fila debe tener encabezados y uno debe llamarse «Correo» (o «Email»). Encabezados que encontré:{' '}
              {r.encabezados.length ? r.encabezados.join(', ') : 'ninguno'}.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Dato etiqueta="Filas leídas" valor={num(r.leidas)} />
              <Dato etiqueta="Egresados válidos" valor={num(r.validos.length)} tono="verde" />
              <Dato etiqueta="Correos repetidos" valor={num(r.repetidos)} tono={r.repetidos > 0 ? 'ambar' : 'slate'} />
              <Dato etiqueta="Filas con error" valor={num(r.errores.length)} tono={r.errores.length > 0 ? 'rojo' : 'slate'} />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Columnas detectadas</p>
              <div className="flex flex-wrap gap-2">
                {columnas.map(([etiqueta, encontrada, nota]) =>
                  encontrada ? (
                    <span key={etiqueta} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                      {etiqueta}
                      <span className="font-normal text-emerald-700">← «{encontrada}»</span>
                    </span>
                  ) : (
                    <span key={etiqueta} className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                      {etiqueta}: no encontrada ({nota})
                    </span>
                  ),
                )}
              </div>
              {r.ignoradas.length > 0 && (
                <p className="text-xs text-slate-500 mt-2">Se ignoran estas columnas: {r.ignoradas.join(', ')}.</p>
              )}
              {r.sinCarrera > 0 && r.columnas.carrera && (
                <p className="text-xs text-amber-700 mt-1">
                  {num(r.sinCarrera)} {r.sinCarrera === 1 ? 'egresado no trae carrera y no aparecerá' : 'egresados no traen carrera y no aparecerán'} al filtrar por carrera.
                </p>
              )}
            </div>

            {carreras.length > 0 && (
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Carreras en el archivo</p>
                <div className="flex flex-wrap gap-2">
                  {carreras.slice(0, 12).map((c) => (
                    <span key={c.carrera} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                      {c.carrera} · {num(c.total)}
                    </span>
                  ))}
                  {carreras.length > 12 && <span className="px-1 py-1 text-xs text-slate-500">y {carreras.length - 12} más</span>}
                </div>
              </div>
            )}

            {r.validos.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 uppercase text-xs font-bold tracking-wider">
                    <tr>
                      <th className="p-2.5">Nombre</th>
                      <th className="p-2.5">Correo</th>
                      <th className="p-2.5">Carrera</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {r.validos.slice(0, 6).map((e) => (
                      <tr key={e.correo}>
                        <td className="p-2.5">{e.nombre || <span className="text-slate-500">—</span>}</td>
                        <td className="p-2.5 font-semibold text-slate-900">{e.correo}</td>
                        <td className="p-2.5">{e.carrera || <span className="text-slate-500">—</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {r.validos.length > 6 && (
                  <p className="px-3 py-2 text-xs text-slate-500 border-t border-slate-100 bg-slate-50/60">
                    …y {num(r.validos.length - 6)} {r.validos.length - 6 === 1 ? 'egresado más' : 'egresados más'}.
                  </p>
                )}
              </div>
            )}

            {r.errores.length > 0 && (
              <details className="rounded-lg border border-rose-200 bg-rose-50/60 p-3 text-xs text-rose-800">
                <summary className="cursor-pointer font-semibold">Ver las {num(r.errores.length)} filas con problemas (no se importarán)</summary>
                <ul className="mt-2 space-y-1">
                  {r.errores.slice(0, 20).map((e) => (
                    <li key={e.fila}>Fila {e.fila}: {e.motivo}</li>
                  ))}
                  {r.errores.length > 20 && <li>…y {num(r.errores.length - 20)} más.</li>}
                </ul>
              </details>
            )}

            {hayBase && (
              <fieldset className="space-y-2">
                <legend className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  ¿Qué hacer con la base actual ({num(totalBase)} egresados)?
                </legend>
                {[
                  ['agregar', 'Agregar y actualizar', `Suma los nuevos y actualiza nombre o carrera de los que ya existen (por correo). ${simulacion ? `${num(simulacion.nuevos)} nuevos · ${num(simulacion.actualizados)} actualizados.` : ''}`],
                  ['reemplazar', 'Reemplazar todo', `Borra la base actual y deja solo los ${num(r.validos.length)} del archivo.`],
                ].map(([valor, titulo, texto]) => (
                  <label
                    key={valor}
                    className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                      modo === valor ? 'border-[#102A45] bg-[#EEF4FC]' : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <input type="radio" name="modo-importacion" value={valor} checked={modo === valor} onChange={() => onModo(valor)} className="mt-1 accent-[#102A45]" />
                    <span className="text-sm">
                      <b className="text-slate-900">{titulo}</b>
                      <span className="block text-xs text-slate-600">{texto}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </>
        )}

        <div className="flex flex-wrap gap-2">
          {!r.sinCorreo && (
            <button
              onClick={onConfirmar}
              disabled={!puedeImportar}
              className="bg-[#102A45] hover:bg-[#0A1E33] text-white text-sm font-semibold px-5 py-2 rounded-lg shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Importar {num(r.validos.length)} {r.validos.length === 1 ? 'egresado' : 'egresados'}
            </button>
          )}
          <button onClick={onCancelar} className="border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold px-4 py-2 rounded-lg">
            {r.sinCorreo ? 'Elegir otro archivo' : 'Cancelar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function BaseDatosTab({ onIrAEnvios }) {
  const { egresados, meta, importar, vaciar, errorGuardado } = useEgresados();
  const [fase, setFase] = useState('inicial'); // inicial | leyendo | previa
  const [archivo, setArchivo] = useState('');
  const [archivoOriginal, setArchivoOriginal] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [modo, setModo] = useState('reemplazar');
  const [arrastrando, setArrastrando] = useState(false);
  const [exito, setExito] = useState(null);
  const [confirmarVaciar, setConfirmarVaciar] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [pagina, setPagina] = useState(1);
  const inputRef = useRef(null);

  const hayBase = egresados.length > 0;
  const carreras = useMemo(() => resumenCarreras(egresados), [egresados]);

  const simulacion = useMemo(
    () => (resultado && !resultado.sinCorreo ? combinar(egresados, resultado.validos, modo) : null),
    [resultado, egresados, modo],
  );

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return egresados;
    return egresados.filter((e) => `${e.nombre} ${e.correo} ${e.carrera}`.toLowerCase().includes(q));
  }, [egresados, busqueda]);
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const procesarArchivo = async (archivoElegido) => {
    if (!archivoElegido) return;
    setError('');
    setExito(null);
    if (!/\.xlsx$/i.test(archivoElegido.name)) {
      setError('Elige un archivo de Excel con extensión .xlsx. Si es .xls o .csv, ábrelo en Excel y guárdalo como «Libro de Excel (.xlsx)».');
      return;
    }
    setFase('leyendo');
    try {
      const { filas } = await leerExcel(archivoElegido);
      setResultado(procesarFilas(filas));
      setArchivoOriginal(archivoElegido);
      setArchivo(archivoElegido.name);
      setModo(hayBase ? 'agregar' : 'reemplazar');
      setFase('previa');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer el archivo.');
      setFase('inicial');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const confirmar = async () => {
    setError('');
    setFase('guardando');
    try {
      const r = await importar(archivoOriginal, modo);
      setExito({ ...r, archivo, modo });
      setResultado(null);
      setFase('inicial');
      setBusqueda('');
      setPagina(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar la importación.');
      setFase('previa');
    }
  };

  const cancelar = () => {
    setResultado(null);
    setFase('inicial');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Base de datos de egresados</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Carga un archivo Excel (.xlsx): el backend lo valida y guarda en SQLite para Envíos y Resultados.
          </p>
        </div>
        <a
          href="/plantilla-egresados.xlsx"
          download
          className="inline-flex items-center gap-1.5 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0 0l-4-4m4 4l4-4"/></svg>
          Descargar plantilla
        </a>
      </div>

      {exito && (
        <div role="status" className="anim-entrada flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>
            {exito.modo === 'reemplazar'
              ? <>Listo: se {exito.total === 1 ? 'importó' : 'importaron'} <b>{num(exito.total)}</b> {exito.total === 1 ? 'egresado' : 'egresados'} desde «{exito.archivo}».</>
              : <>Listo: se agregaron <b>{num(exito.nuevos)}</b> egresados y se actualizaron <b>{num(exito.actualizados)}</b>. La base tiene <b>{num(exito.total)}</b>.</>}
          </span>
          <span className="flex items-center gap-2">
            <button onClick={onIrAEnvios} className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">Ir a Envíos</button>
            <button onClick={() => setExito(null)} aria-label="Cerrar aviso" className="text-emerald-800 hover:bg-emerald-100 rounded-lg px-2 py-1 text-lg leading-none">×</button>
          </span>
        </div>
      )}

      {errorGuardado && (
        <div role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{errorGuardado}</div>
      )}

      {error && (
        <div role="alert" className="anim-entrada rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div>
      )}

      {fase === 'previa' && resultado ? (
        <VistaPrevia
          resultado={resultado}
          archivo={archivo}
          modo={modo}
          onModo={setModo}
          simulacion={simulacion}
          hayBase={hayBase}
          totalBase={egresados.length}
          onConfirmar={confirmar}
          onCancelar={cancelar}
        />
      ) : fase === 'leyendo' || fase === 'guardando' ? (
        <div role="status" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-6 py-12 text-sm text-slate-600">
          <svg className="w-7 h-7 animate-spin text-[#2A65C7]" fill="none" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          {fase === 'guardando' ? 'Guardando en la base de datos…' : 'Leyendo el archivo…'}
        </div>
      ) : (
        <>
          <label
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); procesarArchivo(e.dataTransfer.files?.[0]); }}
            className={`group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 text-center transition-all duration-200 focus-within:ring-2 focus-within:ring-[#D9A74A] focus-within:ring-offset-2 ${
              hayBase ? 'py-6' : 'py-12'
            } ${arrastrando ? 'scale-[1.01] border-[#2A65C7] bg-blue-50' : 'border-slate-300 bg-white hover:border-[#2A65C7] hover:bg-blue-50/40'}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => procesarArchivo(e.target.files?.[0])}
            />
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#102A45]/10 text-[#102A45] transition-transform duration-200 group-hover:-translate-y-1">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 16V4m0 0l-4 4m4-4l4 4"/></svg>
            </span>
            <span className="text-sm font-bold text-slate-800">
              {hayBase ? 'Cargar otro archivo Excel' : 'Arrastra aquí tu archivo Excel'}
            </span>
            <span className="text-xs text-slate-500">
              o <span className="font-semibold text-[#2A65C7] underline">elige un archivo</span> · .xlsx, hasta 10 MB
            </span>
          </label>

          {!hayBase && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
              <h3 className="font-bold text-slate-900 text-sm mb-2">¿Cómo debe ser el archivo?</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs">
                <li>La primera fila lleva los encabezados. Se leen los de <b>Correo</b> (obligatorio), <b>Nombre</b> y <b>Carrera</b>.</li>
                <li>El orden de las columnas no importa, y las columnas extra se ignoran.</li>
                <li>Los correos repetidos se importan una sola vez y las filas sin correo válido se omiten. Antes de guardar verás una vista previa.</li>
              </ul>
            </div>
          )}
        </>
      )}

      {hayBase && fase !== 'previa' && (
        <div className="space-y-5 anim-entrada">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Base actual</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {meta?.archivo ? <>Archivo: <b className="text-slate-700">{meta.archivo}</b> · </> : null}
                  {meta?.actualizadoEn ? `Actualizada el ${fecha(meta.actualizadoEn)}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={onIrAEnvios} className="bg-[#102A45] hover:bg-[#0A1E33] text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-2xs">
                  Ir a Envíos
                </button>
                {confirmarVaciar ? (
                  <span className="inline-flex items-center gap-2 text-xs">
                    <span className="font-semibold text-rose-700">¿Retirar los {num(egresados.length)} egresados de la lista vigente?</span>
                    <button onClick={() => { vaciar(); setConfirmarVaciar(false); }} className="bg-rose-600 hover:bg-rose-700 text-white font-semibold px-3 py-1.5 rounded-lg">Sí, vaciar</button>
                    <button onClick={() => setConfirmarVaciar(false)} className="border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold px-3 py-1.5 rounded-lg">Cancelar</button>
                  </span>
                ) : (
                  <button onClick={() => setConfirmarVaciar(true)} className="border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold px-3 py-2 rounded-lg">
                    Vaciar base
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
              <Dato etiqueta="Egresados" valor={num(egresados.length)} />
              <Dato etiqueta="Carreras" valor={num(carreras.filter((c) => c.carrera !== 'Sin carrera').length)} />
              <Dato
                etiqueta="Sin carrera"
                valor={num(carreras.find((c) => c.carrera === 'Sin carrera')?.total ?? 0)}
                tono={carreras.some((c) => c.carrera === 'Sin carrera') ? 'ambar' : 'slate'}
              />
            </div>

            <div className="space-y-2">
              {carreras.map((c) => (
                <div key={c.carrera} className="flex items-center gap-3 text-xs">
                  <span className="w-48 shrink-0 truncate font-semibold text-slate-700" title={c.carrera}>{c.carrera}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className="anim-barra-x h-full rounded-full bg-[#2A65C7]" style={{ width: `${(c.total / carreras[0].total) * 100}%` }} />
                  </div>
                  <span className="w-12 shrink-0 text-right font-semibold text-slate-600">{num(c.total)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
              <h3 className="font-bold text-slate-900 text-sm">Egresados cargados</h3>
              <div className="w-full sm:w-72">
                <label htmlFor="buscar-base" className="sr-only">Buscar en la base</label>
                <input
                  id="buscar-base"
                  type="search"
                  value={busqueda}
                  onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }}
                  placeholder="Buscar por nombre, correo o carrera"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 transition-shadow focus:bg-white"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#102A45] text-white uppercase text-xs font-bold tracking-wider">
                  <tr>
                    <th className="p-3">Nombre</th>
                    <th className="p-3">Correo electrónico</th>
                    <th className="p-3">Carrera</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {visibles.map((e) => (
                    <tr key={e.id} className="transition-colors hover:bg-slate-50">
                      <td className="p-3">{e.nombre || <span className="text-slate-500">Sin nombre</span>}</td>
                      <td className="p-3 font-semibold text-slate-900">{e.correo}</td>
                      <td className="p-3">{e.carrera || <span className="text-slate-500">Sin carrera</span>}</td>
                    </tr>
                  ))}
                  {filtrados.length === 0 && (
                    <tr>
                      <td colSpan={3} className="p-6 text-center text-slate-500">Ningún egresado coincide con la búsqueda.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Paginador pagina={paginaActual} total={filtrados.length} porPagina={POR_PAGINA} onCambiar={setPagina} etiqueta="egresados" />
          </div>
        </div>
      )}
    </div>
  );
}
