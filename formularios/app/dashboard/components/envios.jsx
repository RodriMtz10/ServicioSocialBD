'use client';

import { useMemo, useState } from 'react';
import MetricCard from './metric';
import Paginador from './paginador';
import { useEgresados } from '../datos';

const POR_PAGINA = 5;
const num = (n) => n.toLocaleString('en-US');

export default function EnviosTab({ onOpenFormularios, onIrABase }) {
  const { egresados, meta } = useEgresados();
  const hayBase = egresados.length > 0;

  const users = useMemo(
    () =>
      egresados.map((e) => ({
        id: e.id,
        email: e.correo,
        career: e.carrera || 'Sin carrera',
        sendStatus: 'Sin enviar',
        sendDate: 'Pendiente de envío',
        responseStatus: 'Sin responder',
        responseDate: 'Aún no enviado',
        actionType: 'enviar',
      })),
    [egresados],
  );

  const [pagina, setPagina] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCareer, setSelectedCareer] = useState('Todas las carreras');
  const [selectedStatus, setSelectedStatus] = useState('Todos los estados');
  const [selectedUsers, setSelectedUsers] = useState([]);

  const carreras = useMemo(
    () => [...new Set(users.map((u) => u.career))].sort((a, b) => a.localeCompare(b, 'es')),
    [users],
  );
  const sinEnviarIds = useMemo(() => users.filter((u) => u.sendStatus === 'Sin enviar').map((u) => u.id), [users]);

  const metricas = useMemo(() => {
    const entregados = users.filter((u) => u.sendStatus === 'Enviado').length;
    const rebotados = users.filter((u) => u.sendStatus === 'Rebotado').length;
    const respondidos = users.filter((u) => u.responseStatus === 'Respondido').length;
    const enviados = entregados + rebotados;
    const total = users.length;
    return {
      usuarios: num(total),
      usuariosSub: hayBase ? `${carreras.filter((c) => c !== 'Sin carrera').length} carreras` : 'Sin base cargada',
      enviados: num(enviados),
      enviadosSub: hayBase ? `${Math.round((enviados / total) * 100)}% del total · ${num(sinEnviarIds.length)} sin enviar` : 'Aún no hay envíos',
      respuestas: num(respondidos),
      respuestasSub: `de ${num(entregados)} correos entregados`,
      tasa: `${entregados ? Math.round((respondidos / entregados) * 100) : 0}%`,
    };
  }, [hayBase, users, carreras, sinEnviarIds]);

  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCareer = selectedCareer === 'Todas las carreras' || u.career === selectedCareer;
    const matchesStatus = selectedStatus === 'Todos los estados' || u.sendStatus === selectedStatus || u.responseStatus === selectedStatus;
    return matchesSearch && matchesCareer && matchesStatus;
  });

  const totalPaginas = Math.max(1, Math.ceil(filteredUsers.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const usuariosPagina = filteredUsers.slice(inicio, inicio + POR_PAGINA);

  const clearFilters = () => {
    setPagina(1);
    setSearchQuery('');
    setSelectedCareer('Todas las carreras');
    setSelectedStatus('Todos los estados');
  };

  const toggleSelectUser = (id) => {
    setSelectedUsers((prev) => (prev.includes(id) ? prev.filter((uId) => uId !== id) : [...prev, id]));
  };

  // "Seleccionar todos" actúa solo sobre los usuarios de la página visible.
  const todosSeleccionados = usuariosPagina.length > 0 && usuariosPagina.every((u) => selectedUsers.includes(u.id));

  const toggleSelectAll = () => {
    const idsPagina = usuariosPagina.map((u) => u.id);
    if (todosSeleccionados) setSelectedUsers((prev) => prev.filter((id) => !idsPagina.includes(id)));
    else setSelectedUsers((prev) => [...new Set([...prev, ...idsPagina])]);
  };

  return (
    <div className="space-y-5">
      {!hayBase && (
        <div className="anim-entrada flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Aún no hay egresados cargados. Sube tu Excel en «Base de datos» para empezar.</span>
          <button onClick={onIrABase} className="bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold px-3 py-1.5 rounded-lg">
            Cargar Excel
          </button>
        </div>
      )}

      {/* Formulario activo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-slate-500">Formulario activo</span>
          <span className="text-xs font-semibold text-slate-500">Ninguno registrado</span>
        </div>
        <div className="flex items-center gap-2">
          {hayBase && (
            <span className="bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-1 rounded">Base: {meta?.archivo ?? 'cargada'}</span>
          )}
          <button onClick={onOpenFormularios} className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg">
            + Registrar formulario
          </button>
        </div>
      </div>

      {/* Tarjetas de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard retraso={0} title="USUARIOS EN LA BASE" value={metricas.usuarios} subtext={metricas.usuariosSub} borderColor="border-l-[#102A45]" icon="users" />
        <MetricCard retraso={70} title="CORREOS ENVIADOS" value={metricas.enviados} subtext={metricas.enviadosSub} borderColor="border-l-[#2A65C7]" icon="mail" />
        <MetricCard retraso={140} title="RESPUESTAS RECIBIDAS" value={metricas.respuestas} subtext={metricas.respuestasSub} borderColor="border-l-emerald-600" icon="check" />
        <MetricCard retraso={210} title="TASA DE RESPUESTA" value={metricas.tasa} subtext="Respondidos sobre entregados" borderColor="border-l-[#D9A74A]" icon="chart" />
      </div>

      {/* Buscador y Filtros con Label Informativo */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        
        {/* Label de Sección */}
        <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-[#102A45] uppercase tracking-wide">
            BÚSQUEDA POR FILTROS
          </span>
          <span className="text-xs text-slate-400">Filtra destinatarios por correo, carrera o estado</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">Buscar por correo</label>
            <input type="text" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPagina(1); }} placeholder="correo@morelia.tecnm.mx" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700" />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-500 block mb-1">Carrera</label>
            <select value={selectedCareer} onChange={(e) => { setSelectedCareer(e.target.value); setPagina(1); }} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
              <option value="Todas las carreras">Todas las carreras</option>
              {carreras.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-semibold text-slate-500">Estado</label>
              <button onClick={clearFilters} className="text-xs text-blue-600 hover:underline">Limpiar filtros</button>
            </div>
            <select value={selectedStatus} onChange={(e) => { setSelectedStatus(e.target.value); setPagina(1); }} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
              <option value="Todos los estados">Todos los estados</option>
              <option value="Sin enviar">Sin enviar</option>
              <option value="Enviado">Enviado</option>
              <option value="Rebotado">Rebotado</option>
              <option value="Respondido">Respondido</option>
            </select>
          </div>
        </div>

        <div className="bg-blue-50/60 p-3 rounded-lg border border-blue-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-x-3 text-slate-600">
            <span><b>{selectedUsers.length} destinatarios</b> seleccionados.</span>
            <button onClick={() => setSelectedUsers(sinEnviarIds)} className="text-blue-700 font-semibold underline">Seleccionar los {num(sinEnviarIds.length)} sin enviar</button>
          </div>
          <button disabled={selectedUsers.length === 0} className="bg-[#102A45] hover:bg-[#0A1E33] text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
            Enviar enlace de Forms ({selectedUsers.length})
          </button>
        </div>
      </div>

      {/* Tabla de Destinatarios (Solo Correo Electrónico) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#102A45] text-white uppercase text-xs font-bold tracking-wider">
            <tr>
              <th className="p-3 w-10 text-center">
                <input type="checkbox" onChange={toggleSelectAll} checked={todosSeleccionados} className="rounded accent-[#102A45]" />
              </th>
              <th className="p-3">CORREO ELECTRÓNICO</th>
              <th className="p-3">CARRERA</th>
              <th className="p-3">ESTADO DE ENVÍO</th>
              <th className="p-3">RESPUESTA</th>
              <th className="p-3 text-right">ACCIONES</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {usuariosPagina.map((u, i) => {
              const isSelected = selectedUsers.includes(u.id);
              return (
                <tr key={u.id} style={{ animationDelay: `${i * 35}ms` }} className={`anim-entrada transition-colors duration-150 ${isSelected ? 'bg-[#EEF4FC]' : 'hover:bg-slate-50'}`}>
                  <td className="p-3 text-center">
                    <input type="checkbox" checked={isSelected} onChange={() => toggleSelectUser(u.id)} className="rounded accent-[#102A45]" />
                  </td>
                  <td className="p-3 font-semibold text-slate-900">
                    {u.email}
                  </td>
                  <td className="p-3 text-slate-600">{u.career}</td>
                  <td className="p-3">
                    {u.sendStatus === 'Enviado' && (
                      <div>
                        <span className="bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full text-xs">Enviado</span>
                        <div className="text-xs text-slate-400 mt-0.5">{u.sendDate}</div>
                      </div>
                    )}
                    {u.sendStatus === 'Sin enviar' && (
                      <div>
                        <span className="bg-amber-100 text-amber-900 font-semibold px-2 py-0.5 rounded-full text-xs">Sin enviar</span>
                        <div className="text-xs text-slate-400 mt-0.5">{u.sendDate}</div>
                      </div>
                    )}
                    {u.sendStatus === 'Rebotado' && (
                      <div>
                        <span className="bg-rose-100 text-rose-800 font-semibold px-2 py-0.5 rounded-full text-xs">Rebotado</span>
                        <div className="text-xs text-slate-400 mt-0.5">{u.sendDate}</div>
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    {u.responseStatus === 'Respondido' ? (
                      <div>
                        <div className="flex items-center gap-1 text-emerald-800 font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Respondido
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">{u.responseDate}</div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-1 text-slate-500 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full border border-slate-400"></span> Sin responder
                        </div>
                        <div className={`text-xs mt-0.5 ${u.responseStatus === 'Rebotado' ? 'text-rose-600 font-bold' : u.responseDate.includes('Hace') ? 'text-amber-700 font-bold' : 'text-slate-400'}`}>
                          {u.responseDate}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {u.actionType === 'enviar' && (
                        <button className="bg-[#102A45] hover:bg-[#0A1E33] text-white px-2.5 py-1 rounded-lg font-semibold text-xs">Enviar</button>
                      )}
                      {u.actionType === 'reenviar' && (
                        <button className="bg-[#FFF9EA] border border-[#E0C078] text-[#7A5814] px-2.5 py-1 rounded-lg font-semibold text-xs">Reenviar</button>
                      )}
                      {u.actionType === 'corregir' && (
                        <button className="bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-1 rounded-lg font-semibold text-xs">Corregir correo</button>
                      )}
                      <button className="border border-slate-200 hover:bg-slate-100 p-1 rounded-lg text-slate-500">···</button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">{hayBase ? 'Ningún usuario coincide con los filtros.' : 'No hay destinatarios todavía. Carga tu Excel en «Base de datos».'}</td>
              </tr>
            )}
          </tbody>
        </table>

        <Paginador pagina={paginaActual} total={filteredUsers.length} porPagina={POR_PAGINA} onCambiar={setPagina} />
      </div>
    </div>
  );
}
