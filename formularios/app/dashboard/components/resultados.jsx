'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import MetricCard from './metric';
import { exportarCsv, importarRespuestas, listarFormularios, obtenerMetricas } from '@/lib/servicios';

export default function ResultadosTab() {
  const [formularios, setFormularios] = useState([]);
  const [formularioId, setFormularioId] = useState('');
  const [metricas, setMetricas] = useState(null);
  const [carrerasSel, setCarrerasSel] = useState([]);
  const [archivo, setArchivo] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const inputRef = useRef(null);

  const cargarFormularios = useCallback(async () => {
    try {
      const lista = await listarFormularios();
      setFormularios(lista);
      setFormularioId((actual) => actual && lista.some((f) => String(f.id) === actual) ? actual : (lista.find((f) => f.estado === 'activa')?.id ?? lista[0]?.id ?? '').toString());
    } catch (e) { setError(e.message || 'No se pudieron cargar los formularios.'); }
  }, []);

  const cargarMetricas = useCallback(async () => {
    if (!formularioId) { setMetricas(null); return; }
    setCargando(true); setError('');
    try { setMetricas(await obtenerMetricas(Number(formularioId), carrerasSel)); }
    catch (e) { setError(e.message || 'No se pudieron cargar las métricas.'); }
    finally { setCargando(false); }
  }, [formularioId, carrerasSel]);

  // La llamada inicia una consulta asíncrona y actualiza el estado al recibir la respuesta.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargarFormularios(); }, [cargarFormularios]);
  // La llamada inicia una consulta asíncrona y actualiza el estado al recibir la respuesta.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargarMetricas(); }, [cargarMetricas]);

  const sincronizar = async (confirmar) => {
    if (!archivo || !formularioId) return;
    setCargando(true); setError(''); setMensaje('');
    try {
      const resultado = await importarRespuestas(Number(formularioId), archivo, confirmar);
      if (confirmar) {
        setMensaje(`Sincronización completada: ${resultado.nuevas} respuestas nuevas y ${resultado.actualizadas} actualizadas.`);
        setPrevia(null); setArchivo(null); if (inputRef.current) inputRef.current.value = '';
        await cargarMetricas();
      } else {
        setPrevia(resultado);
      }
    } catch (e) { setError(e.message || 'No se pudo sincronizar el archivo.'); }
    finally { setCargando(false); }
  };

  const exportar = async () => {
    if (!formularioId) return;
    setError('');
    try { await exportarCsv(Number(formularioId), carrerasSel); }
    catch (e) { setError(e.message || 'No se pudo exportar el CSV.'); }
  };

  const toggleCarrera = (carrera) => setCarrerasSel((prev) => prev.includes(carrera) ? prev.filter((c) => c !== carrera) : [...prev, carrera]);
  const k = metricas?.kpis;
  const porcentaje = (v) => v == null ? '—' : `${Math.round(v * 100)}%`;

  return (
    <div className="space-y-6">
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
      {mensaje && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{mensaje}</div>}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><label className="text-xs font-bold text-slate-400 block uppercase mb-1">Formulario</label><select value={formularioId} onChange={(e) => { setFormularioId(e.target.value); setCarrerasSel([]); setPrevia(null); }} className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-700 min-w-64"><option value="">Sin formularios</option>{formularios.map((f) => <option key={f.id} value={f.id}>{f.nombre}{f.estado === 'activa' ? ' · Activo' : ''}</option>)}</select></div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="border border-slate-300 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg cursor-pointer hover:bg-slate-50">Seleccionar Excel<input ref={inputRef} type="file" accept=".xlsx" className="hidden" onChange={(e) => { setArchivo(e.target.files?.[0] || null); setPrevia(null); setMensaje(''); }} /></label>
            <button disabled={!archivo || !formularioId || cargando} onClick={() => sincronizar(false)} className="border border-slate-300 text-slate-700 text-xs font-semibold px-3 py-2 rounded-lg disabled:opacity-50">{cargando ? 'Procesando…' : 'Revisar archivo'}</button>
            <button disabled={!formularioId} onClick={exportar} className="bg-[#102A45] text-white text-xs font-semibold px-4 py-2 rounded-lg disabled:opacity-50">Exportar CSV</button>
          </div>
        </div>
        {archivo && <p className="text-xs text-slate-500">Archivo seleccionado: <b>{archivo.name}</b></p>}
        {previa && <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 space-y-2"><b>Vista previa: {previa.filas_leidas} filas leídas, {previa.nuevas} nuevas, {previa.actualizadas} actualizables.</b>{previa.advertencias?.map((a, i) => <p key={i}>• {a}</p>)}<div className="flex gap-2"><button disabled={cargando} onClick={() => sincronizar(true)} className="bg-[#102A45] text-white px-3 py-2 rounded-md font-semibold">Confirmar sincronización</button><button onClick={() => { setPrevia(null); setArchivo(null); if (inputRef.current) inputRef.current.value = ''; }} className="border border-slate-300 px-3 py-2 rounded-md">Cancelar</button></div></div>}
        <div><label className="text-xs font-semibold text-slate-500 block mb-2">Filtrar por carrera</label><div className="flex flex-wrap gap-2"><button onClick={() => setCarrerasSel([])} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${carrerasSel.length === 0 ? 'bg-[#102A45] text-white' : 'bg-slate-100 text-slate-600'}`}>Todas</button>{(metricas?.carreras_disponibles || []).map((c) => <button key={c} onClick={() => toggleCarrera(c)} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${carrerasSel.includes(c) ? 'bg-[#102A45] text-white' : 'bg-slate-100 text-slate-600'}`}>{c}</button>)}</div></div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard retraso={0} title="RESPUESTAS RECIBIDAS" value={k?.respuestas ?? '—'} subtext={metricas?.formulario.nombre || 'Selecciona un formulario'} borderColor="border-l-[#102A45]" />
        <MetricCard retraso={70} title="TASA DE RESPUESTA" value={porcentaje(k?.tasa_respuesta)} subtext="Respondidos sobre entregados" borderColor="border-l-[#D9A74A]" />
        <MetricCard retraso={140} title="CORREOS ENTREGADOS" value={k?.entregados ?? '—'} subtext="Envíos confirmados" borderColor="border-l-[#2A65C7]" />
        <MetricCard retraso={210} title="POR RESPONDER" value={k?.por_responder ?? '—'} subtext="Destinatarios pendientes" borderColor="border-l-slate-400" />
      </div>

      {cargando && <p className="text-xs text-slate-500" role="status">Actualizando información…</p>}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3"><h3 className="font-bold text-slate-900 text-sm">Respuestas por carrera</h3>{metricas?.por_carrera?.length ? metricas.por_carrera.map((r) => <div key={r.carrera} className="space-y-1"><div className="flex justify-between text-xs"><span>{r.carrera}</span><b>{r.respuestas} · {Math.round(r.porcentaje)}%</b></div><div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-[#2A65C7]" style={{ width: `${Math.max(0, Math.min(100, r.porcentaje))}%` }} /></div></div>) : <p className="text-xs text-slate-500 py-8 text-center">Sin datos todavía.</p>}</div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3"><h3 className="font-bold text-slate-900 text-sm">Respuestas por día</h3>{metricas?.por_dia?.length ? <div className="space-y-2 max-h-64 overflow-auto">{metricas.por_dia.map((r) => <div key={r.fecha} className="flex justify-between border-b border-slate-100 pb-1 text-xs"><span>{r.fecha}</span><b>{r.respuestas}</b></div>)}</div> : <p className="text-xs text-slate-500 py-8 text-center">Sin datos todavía.</p>}</div>
      </div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3"><h3 className="font-bold text-slate-900 text-base">Resultados por pregunta</h3><p className="text-xs text-slate-400">Resumen calculado a partir de las respuestas sincronizadas.</p>{metricas?.preguntas?.length ? metricas.preguntas.map((p, i) => <div key={`${p.pregunta}-${i}`} className="border-b border-slate-100 pb-3"><div className="flex justify-between gap-3"><b className="text-sm text-slate-800">{p.pregunta}</b><span className="text-xs text-slate-500">{p.respondidas} respuestas</span></div>{p.tipo === 'escala' ? <p className="text-xs text-slate-600 mt-2">Promedio: <b>{p.promedio.toFixed(2)}</b> · Distribución: {Object.entries(p.distribucion).map(([v, n]) => `${v}: ${n}`).join(' · ')}</p> : p.opciones ? <div className="mt-2 space-y-1">{p.opciones.map((o) => <div key={o.opcion} className="flex justify-between text-xs"><span>{o.opcion}</span><b>{o.total} ({Math.round(o.porcentaje)}%)</b></div>)}</div> : <p className="text-xs text-slate-600 mt-2">{p.total} respuestas de texto · {p.muestras?.slice(0, 3).join(' / ')}</p>}</div>) : <p className="text-xs text-slate-500 py-8 text-center">Registra un formulario y sincroniza sus respuestas para ver los resultados.</p>}</div>
    </div>
  );
}
