'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import MetricCard from './metric';
import Paginador from './paginador';
import { continuarEnvio, detalleEnvios, lanzarEnvio, listarFormularios, resumenEnvios } from '@/lib/servicios';

const POR_PAGINA = 8;
const num = (n) => (n || 0).toLocaleString('es-MX');

export default function EnviosTab({ onOpenFormularios, onIrABase }) {
  const [formularios, setFormularios] = useState([]);
  const [formularioId, setFormularioId] = useState('');
  const [usuarios, setUsuarios] = useState([]);
  const [resumen, setResumen] = useState(null);
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState('');
  const [carrera, setCarrera] = useState('Todas las carreras');
  const [estado, setEstado] = useState('Todos los estados');
  const [cargando, setCargando] = useState(true);
  const [accion, setAccion] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const cargarFormularios = useCallback(async () => {
    try {
      const lista = await listarFormularios();
      setFormularios(lista);
      setFormularioId((actual) => actual && lista.some((f) => String(f.id) === actual) ? actual : (lista.find((f) => f.estado === 'activa')?.id ?? '').toString());
    } catch (e) { setError(e.message || 'No se pudieron cargar los formularios.'); }
  }, []);

  const cargarDatos = useCallback(async () => {
    if (!formularioId) { setUsuarios([]); setResumen(null); setCargando(false); return; }
    setCargando(true);
    try {
      const [detalle, estadoEnvios] = await Promise.all([detalleEnvios(Number(formularioId)), resumenEnvios(Number(formularioId))]);
      setUsuarios(detalle); setResumen(estadoEnvios); setError('');
    } catch (e) { setError(e.message || 'No se pudo consultar el estado de los envíos.'); }
    finally { setCargando(false); }
  }, [formularioId]);

  // La llamada inicia una consulta asíncrona y actualiza el estado al recibir la respuesta.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargarFormularios(); }, [cargarFormularios]);
  // La llamada inicia una consulta asíncrona y actualiza el estado al recibir la respuesta.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  const carreras = useMemo(() => [...new Set(usuarios.map((u) => u.carrera || 'Sin carrera'))].sort((a, b) => a.localeCompare(b, 'es')), [usuarios]);
  const filtrados = useMemo(() => usuarios.filter((u) => {
    const q = busqueda.toLowerCase();
    const status = u.respondio ? 'Respondido' : u.estado_envio === 'enviado' ? 'Enviado' : u.estado_envio === 'fallido' ? 'Fallido' : u.estado_envio === 'pendiente' ? 'Pendiente' : 'Sin enviar';
    return (!q || `${u.correo} ${u.nombre || ''}`.toLowerCase().includes(q)) && (carrera === 'Todas las carreras' || (u.carrera || 'Sin carrera') === carrera) && (estado === 'Todos los estados' || status === estado);
  }), [usuarios, busqueda, carrera, estado]);
  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);
  const pendientes = usuarios.filter((u) => u.estado_envio === 'sin_enviar' || u.estado_envio === 'pendiente').length;
  const entregados = resumen?.enviados || 0;
  const respondidos = usuarios.filter((u) => u.respondio).length;
  const tasa = entregados ? `${Math.round(respondidos / entregados * 100)}%` : '0%';
  const formularioActivo = formularios.find((f) => String(f.id) === formularioId);

  const iniciarEnvio = async () => {
    if (!formularioId) return;
    if (!window.confirm(`¿Enviar el formulario «${formularioActivo?.nombre}» a toda la lista vigente (${usuarios.length} destinatarios)?`)) return;
    setAccion(true); setError(''); setMensaje('');
    try {
      const r = await lanzarEnvio(Number(formularioId));
      setMensaje(`Proceso iniciado: ${r.encolados} correos en cola; ${r.ya_existian} ya estaban registrados. ${r.modo === 'consola' ? 'Modo de prueba: no se enviaron correos reales; revisa la terminal del backend.' : 'Envío SMTP real activado.'}`);
      await cargarDatos();
    } catch (e) { setError(e.message || 'No se pudo iniciar el envío.'); }
    finally { setAccion(false); }
  };

  const reanudar = async (incluirFallidos = false) => {
    if (!formularioId) return;
    setAccion(true); setError(''); setMensaje('');
    try {
      const r = await continuarEnvio(Number(formularioId), incluirFallidos);
      setMensaje(incluirFallidos ? `Se reintentaron los envíos fallidos; ${r.pendientes} quedan pendientes.` : `Se reanudó el proceso con ${r.pendientes} envíos pendientes.`);
      await cargarDatos();
    } catch (e) { setError(e.message || 'No se pudo reanudar el envío.'); }
    finally { setAccion(false); }
  };

  return (
    <div className="space-y-5">
      {!usuarios.length && !cargando && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><span>{formularioId ? 'No hay destinatarios en la lista vigente. Sube tu Excel en Base de datos.' : 'Registra y activa un formulario para comenzar.'}</span><button onClick={formularioId ? onIrABase : onOpenFormularios} className="bg-white border border-amber-300 px-3 py-1.5 rounded-lg text-xs font-semibold">{formularioId ? 'Cargar Excel' : 'Registrar formulario'}</button></div>}
      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
      {mensaje && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{mensaje}</div>}

      <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-3"><label className="text-xs font-bold text-slate-500">Formulario</label><select value={formularioId} onChange={(e) => { setFormularioId(e.target.value); setPagina(1); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"><option value="">Selecciona un formulario activo</option>{formularios.map((f) => <option key={f.id} value={f.id}>{f.nombre} · {f.estado}</option>)}</select></div><button onClick={onOpenFormularios} className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg">+ Registrar formulario</button></div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"><MetricCard retraso={0} title="USUARIOS EN LA BASE" value={num(usuarios.length)} subtext={`${carreras.length} carreras`} borderColor="border-l-[#102A45]" icon="users" /><MetricCard retraso={70} title="CORREOS ENVIADOS" value={num(entregados)} subtext={`${num(resumen?.pendientes)} pendientes`} borderColor="border-l-[#2A65C7]" icon="mail" /><MetricCard retraso={140} title="RESPUESTAS RECIBIDAS" value={num(respondidos)} subtext="Respuestas vinculadas por correo" borderColor="border-l-emerald-600" icon="check" /><MetricCard retraso={210} title="TASA DE RESPUESTA" value={tasa} subtext="Respondidos sobre enviados" borderColor="border-l-[#D9A74A]" icon="chart" /></div>

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4"><div className="border-b border-slate-100 pb-2 flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-[#102A45] uppercase tracking-wide">BÚSQUEDA POR FILTROS</span><span className="text-xs text-slate-400">Filtra destinatarios por correo, carrera o estado</span></div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4"><div><label className="text-xs font-semibold text-slate-500 block mb-1">Buscar por correo</label><input value={busqueda} onChange={(e) => { setBusqueda(e.target.value); setPagina(1); }} placeholder="correo@ejemplo.com" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs" /></div><div><label className="text-xs font-semibold text-slate-500 block mb-1">Carrera</label><select value={carrera} onChange={(e) => { setCarrera(e.target.value); setPagina(1); }} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"><option>Todas las carreras</option>{carreras.map((c) => <option key={c}>{c}</option>)}</select></div><div><label className="text-xs font-semibold text-slate-500 block mb-1">Estado</label><select value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(1); }} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"><option>Todos los estados</option><option>Sin enviar</option><option>Pendiente</option><option>Enviado</option><option>Fallido</option><option>Respondido</option></select></div></div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50/60 p-3 text-xs"><span className="text-slate-600">{num(usuarios.length)} destinatarios en la lista vigente · {num(pendientes)} pendientes de envío</span><div className="flex gap-2"><button onClick={cargarDatos} disabled={cargando || accion || !formularioId} className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold disabled:opacity-50">Actualizar</button><button onClick={() => reanudar(false)} disabled={accion || !formularioId || !resumen?.pendientes} className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-semibold disabled:opacity-50">Reanudar pendientes</button><button onClick={() => reanudar(true)} disabled={accion || !formularioId || !resumen?.fallidos} className="rounded-lg border border-rose-200 bg-white px-3 py-2 font-semibold text-rose-700 disabled:opacity-50">Reintentar fallidos ({num(resumen?.fallidos)})</button><button onClick={iniciarEnvio} disabled={accion || !formularioId || formularioActivo?.estado !== 'activa' || !usuarios.length} className="rounded-lg bg-[#102A45] px-4 py-2 font-semibold text-white disabled:opacity-50">{accion ? 'Procesando…' : 'Enviar a toda la lista'}</button></div></div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="bg-[#102A45] text-white uppercase text-xs font-bold tracking-wider"><tr><th className="p-3">NOMBRE</th><th className="p-3">CORREO</th><th className="p-3">CARRERA</th><th className="p-3">ENVÍO</th><th className="p-3">RESPUESTA</th></tr></thead><tbody className="divide-y divide-slate-100 text-slate-700">{cargando ? <tr><td colSpan={5} className="p-8 text-center">Cargando destinatarios…</td></tr> : visibles.length ? visibles.map((u) => <tr key={u.id}><td className="p-3">{u.nombre || '—'}</td><td className="p-3 font-semibold text-slate-900">{u.correo}</td><td className="p-3">{u.carrera || 'Sin carrera'}</td><td className="p-3">{({ sin_enviar: 'Sin enviar', pendiente: 'Pendiente', enviado: 'Enviado', fallido: 'Fallido' })[u.estado_envio]}</td><td className="p-3">{u.respondio ? <span className="text-emerald-700 font-semibold">Respondido</span> : 'Sin responder'}</td></tr>) : <tr><td colSpan={5} className="p-8 text-center text-slate-500">No hay destinatarios que coincidan con los filtros.</td></tr>}</tbody></table></div><div className="p-3 border-t border-slate-100"><Paginador pagina={paginaActual} total={filtrados.length} porPagina={POR_PAGINA} onCambiar={setPagina} etiqueta="destinatarios" /></div></div>
    </div>
  );
}
