'use client';

import { useCallback, useEffect, useState } from 'react';
import { cambiarEstado, listarFormularios, registrarFormulario } from '@/lib/servicios';

const ESTADOS = {
  borrador: 'Borrador',
  activa: 'Activa',
  cerrada: 'Cerrada',
  archivada: 'Archivada',
};

export default function FormulariosTab() {
  const [formularios, setFormularios] = useState([]);
  const [nombre, setNombre] = useState('');
  const [url, setUrl] = useState('');
  const [libroExcelId, setLibroExcelId] = useState('');
  const [columnaCarrera, setColumnaCarrera] = useState('Carrera');
  const [prellenarCorreo, setPrellenarCorreo] = useState(true);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setFormularios(await listarFormularios(true));
      setError('');
    } catch (e) {
      setError(e.message || 'No se pudieron consultar los formularios.');
    } finally {
      setCargando(false);
    }
  }, []);

  // La llamada inicia una consulta asíncrona y actualiza el estado al recibir la respuesta.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { cargar(); }, [cargar]);

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError('');
    setExito('');
    try {
      await registrarFormulario({
        nombre: nombre.trim(),
        url: url.trim(),
        libro_excel_id: libroExcelId.trim() || null,
        columna_carrera: columnaCarrera.trim() || null,
        prellenar_correo: prellenarCorreo,
      });
      setNombre(''); setUrl(''); setLibroExcelId('');
      setExito('Formulario registrado correctamente.');
      await cargar();
    } catch (e2) {
      setError(e2.message || 'No se pudo registrar el formulario.');
    } finally {
      setGuardando(false);
    }
  };

  const actualizarEstado = async (id, estado) => {
    setError(''); setExito('');
    try {
      await cambiarEstado(id, estado);
      setExito(`Estado actualizado a «${ESTADOS[estado]}».`);
      await cargar();
    } catch (e) {
      setError(e.message || 'No se pudo cambiar el estado.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Formularios</h2>
        <p className="text-xs text-slate-500 mt-0.5">Registra tus formularios de Microsoft Forms. Solo uno puede estar activo a la vez.</p>
      </div>

      {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
      {exito && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{exito}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#102A45] text-white uppercase text-xs tracking-wider font-bold">
                <tr><th className="p-3">FORMULARIO</th><th className="p-3">ESTADO</th><th className="p-3">FECHA DE REGISTRO</th><th className="p-3 text-right">ACCIONES</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {cargando ? <tr><td colSpan={4} className="p-8 text-center text-slate-500">Cargando formularios…</td></tr> : formularios.length === 0 ? <tr><td colSpan={4} className="p-8 text-center text-slate-500">Aún no hay formularios registrados. Usa el panel de la derecha para agregar el primero.</td></tr> : formularios.map((f) => (
                  <tr key={f.id}>
                    <td className="p-3"><b className="block text-slate-900">{f.nombre}</b><a href={f.url} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline break-all">Abrir formulario</a></td>
                    <td className="p-3"><span className={`rounded-full px-2 py-1 font-semibold ${f.estado === 'activa' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{ESTADOS[f.estado] || f.estado}</span></td>
                    <td className="p-3">{new Date(f.creado_en).toLocaleDateString('es-MX')}</td>
                    <td className="p-3"><div className="flex justify-end gap-2 flex-wrap">
                      {f.estado !== 'activa' && f.estado !== 'archivada' && <button onClick={() => actualizarEstado(f.id, 'activa')} className="rounded-md bg-emerald-700 px-2.5 py-1.5 text-white font-semibold">Activar</button>}
                      {f.estado === 'activa' && <button onClick={() => actualizarEstado(f.id, 'cerrada')} className="rounded-md border border-slate-300 px-2.5 py-1.5 font-semibold">Cerrar</button>}
                      {f.estado !== 'archivada' && <button onClick={() => actualizarEstado(f.id, 'archivada')} className="rounded-md border border-slate-300 px-2.5 py-1.5 font-semibold">Archivar</button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400">Para activar otro formulario, primero cierra el que está activo.</p>
        </div>

        <form onSubmit={guardar} className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Registrar formulario</h3>
          <div className="space-y-3 text-xs">
            <div><label className="font-semibold text-slate-700 block mb-1">Nombre del formulario</label><input required value={nombre} onChange={(e) => setNombre(e.target.value)} type="text" placeholder="Ej. Satisfacción de servicios" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" /></div>
            <div><label className="font-semibold text-slate-700 block mb-1">Enlace de Microsoft Forms</label><input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://forms.office.com/..." className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" /></div>
            <div><label className="font-semibold text-slate-700 block mb-1">ID de la hoja de respuestas (opcional)</label><input value={libroExcelId} onChange={(e) => setLibroExcelId(e.target.value)} placeholder="ID del libro de Excel" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" /></div>
            <div><label className="font-semibold text-slate-700 block mb-1">Pregunta usada para filtrar por carrera</label><input value={columnaCarrera} onChange={(e) => setColumnaCarrera(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" /></div>
            <label className="flex items-start gap-2 cursor-pointer"><input type="checkbox" checked={prellenarCorreo} onChange={(e) => setPrellenarCorreo(e.target.checked)} className="mt-0.5 rounded accent-[#102A45]" /><span className="text-slate-700"><b>Prellenar el enlace con el correo de cada usuario</b><span className="block text-xs text-slate-500">El enlace debe incluir el marcador CORREO_USUARIO en la pregunta de correo de Microsoft Forms. Si no lo tienes, desactiva esta opción.</span></span></label>
            <button disabled={guardando} className="w-full bg-[#102A45] hover:bg-[#0A1E33] disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-xs">{guardando ? 'Guardando…' : 'Guardar formulario'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
