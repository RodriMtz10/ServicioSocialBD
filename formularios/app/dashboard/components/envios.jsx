'use client';

import { useState } from 'react';
import MetricCard from './metric';

const initialUsers = [
  { id: 1, email: 'usuario1@morelia.tecnm.mx', initials: 'U1', career: 'Ing. Sistemas Computacionales', sendStatus: 'Enviado', sendDate: '12 oct 2026', responseStatus: 'Respondido', responseDate: '13 oct 2026', actionType: 'none' },
  { id: 2, email: 'usuario2@morelia.tecnm.mx', initials: 'U2', career: 'Ing. Industrial', sendStatus: 'Sin enviar', sendDate: 'En cola · lote 22', responseStatus: 'Sin responder', responseDate: 'Aún no enviado', actionType: 'enviar' },
  { id: 3, email: 'usuario3@morelia.tecnm.mx', initials: 'U3', career: 'Ing. Gestión Empresarial', sendStatus: 'Enviado', sendDate: '12 oct 2026', responseStatus: 'Respondido', responseDate: '14 oct 2026', actionType: 'none' },
  { id: 4, email: 'usuario4@morelia.tecnm.mx', initials: 'U4', career: 'Ing. Electrónica', sendStatus: 'Enviado', sendDate: '12 oct 2026', responseStatus: 'Sin responder', responseDate: 'Hace 7 días', actionType: 'reenviar' },
  { id: 5, email: 'usuario5@morelia.tecnm.mx', initials: 'U5', career: 'Ing. Mecánica', sendStatus: 'Rebotado', sendDate: '12 oct 2026', responseStatus: 'Sin responder', responseDate: 'Correo no entregado', actionType: 'corregir' },
  { id: 6, email: 'usuario6@morelia.tecnm.mx', initials: 'U6', career: 'Arquitectura', sendStatus: 'Enviado', sendDate: '16 oct 2026', responseStatus: 'Sin responder', responseDate: 'Hace 1 día', actionType: 'reenviar' },
  { id: 7, email: 'usuario7@morelia.tecnm.mx', initials: 'U7', career: 'Ing. Civil', sendStatus: 'Enviado', sendDate: '15 oct 2026', responseStatus: 'Respondido', responseDate: '15 oct 2026', actionType: 'none' },
  { id: 8, email: 'usuario8@morelia.tecnm.mx', initials: 'U8', career: 'Ing. Sistemas Computacionales', sendStatus: 'Sin enviar', sendDate: 'En cola · lote 22', responseStatus: 'Sin responder', responseDate: 'Aún no enviado', actionType: 'enviar' },
];

export default function EnviosTab({ onOpenFormularios }) {
  const [users, setUsers] = useState(initialUsers);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCareer, setSelectedCareer] = useState('Todas las carreras');
  const [selectedStatus, setSelectedStatus] = useState('Todos los estados');
  const [selectedUsers, setSelectedUsers] = useState([2, 8]);

  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCareer = selectedCareer === 'Todas las carreras' || u.career === selectedCareer;
    const matchesStatus = selectedStatus === 'Todos los estados' || u.sendStatus === selectedStatus || u.responseStatus === selectedStatus;
    return matchesSearch && matchesCareer && matchesStatus;
  });

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCareer('Todas las carreras');
    setSelectedStatus('Todos los estados');
  };

  const toggleSelectUser = (id) => {
    setSelectedUsers((prev) => prev.includes(id) ? prev.filter((uId) => uId !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedUsers.length === filteredUsers.length) setSelectedUsers([]);
    else setSelectedUsers(filteredUsers.map((u) => u.id));
  };

  return (
    <div className="space-y-5">
      {/* Banner Formulario Activo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold text-slate-500">Formulario activo</span>
          <select className="bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800">
            <option>Satisfacción de servicios</option>
          </select>
          <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Activo desde el 12 oct 2026
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-1 rounded">Datos de ejemplo</span>
          <button onClick={onOpenFormularios} className="bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg">
            + Registrar formulario
          </button>
        </div>
      </div>

      {/* Tarjetas de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="USUARIOS EN LA BASE" value="5,000" subtext="7 carreras" borderColor="border-l-[#102A45]" icon="users" />
        <MetricCard title="CORREOS ENVIADOS" value="4,200" subtext="84% del total · 800 sin enviar" borderColor="border-l-[#2A65C7]" icon="mail" />
        <MetricCard title="RESPUESTAS RECIBIDAS" value="1,386" subtext="de 4,074 correos entregados" borderColor="border-l-emerald-600" icon="check" />
        <MetricCard title="TASA DE RESPUESTA" value="34%" subtext="Respondidos sobre entregados" borderColor="border-l-[#D9A74A]" icon="chart" />
      </div>

      {/* Envío por lotes */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex justify-between items-center text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">Envío por lotes</span>
            <span className="bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded text-[10px]">En curso</span>
            <span className="text-slate-400 text-[11px]">Lote 21 de 25 · 200 correos por lote</span>
          </div>
          <button className="border border-slate-300 hover:bg-slate-50 text-slate-700 text-[11px] font-semibold px-3 py-1 rounded-lg">Pausar envío</button>
        </div>

        <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-0.5">
          <div className="h-full bg-[#0D8A56] rounded-l" style={{ width: '28%' }}></div>
          <div className="h-full bg-[#8CA2C0]" style={{ width: '54%' }}></div>
          <div className="h-full bg-[#C93B3B]" style={{ width: '2.5%' }}></div>
          <div className="h-full bg-[#E6B85C] rounded-r" style={{ width: '15.5%' }}></div>
        </div>

        <div className="bg-[#FFF9EA] border border-[#FBE3B5] rounded-xl p-3 flex items-center justify-between text-xs">
          <span className="text-[#7A5814]"><b>2,688 usuarios</b> recibieron el enlace y aún no responden.</span>
          <button className="bg-white border border-[#E0C078] text-[#7A5814] font-semibold px-3 py-1 rounded-lg text-[11px]">Enviar recordatorio a pendientes (2,688)</button>
        </div>
      </div>

      {/* Buscador y Filtros con Label Informativo */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        
        {/* Label de Sección */}
        <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
          <span className="text-xs font-bold text-[#102A45] uppercase tracking-wide">
            BÚSQUEDA POR FILTROS
          </span>
          <span className="text-[10px] text-slate-400">Filtra destinatarios por correo, carrera o estado</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-[11px] font-semibold text-slate-500 block mb-1">Buscar por correo</label>
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="correo@morelia.tecnm.mx" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700" />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-500 block mb-1">Carrera</label>
            <select value={selectedCareer} onChange={(e) => setSelectedCareer(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
              <option value="Todas las carreras">Todas las carreras</option>
              <option value="Ing. Sistemas Computacionales">Ing. Sistemas Computacionales</option>
              <option value="Ing. Industrial">Ing. Industrial</option>
              <option value="Ing. Gestión Empresarial">Ing. Gestión Empresarial</option>
              <option value="Ing. Electrónica">Ing. Electrónica</option>
              <option value="Ing. Mecánica">Ing. Mecánica</option>
              <option value="Arquitectura">Arquitectura</option>
              <option value="Ing. Civil">Ing. Civil</option>
            </select>
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-[11px] font-semibold text-slate-500">Estado</label>
              <button onClick={clearFilters} className="text-[10px] text-blue-600 hover:underline">Limpiar filtros</button>
            </div>
            <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700">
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
            <span><b>{selectedUsers.length} destinatarios</b> seleccionados en esta página.</span>
            <button className="text-blue-700 font-semibold underline">Seleccionar los 800 sin enviar</button>
          </div>
          <button className="bg-[#102A45] hover:bg-[#0A1E33] text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-2xs">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
            Enviar enlace de Forms ({selectedUsers.length})
          </button>
        </div>
      </div>

      {/* Tabla de Destinatarios (Solo Correo Electrónico) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#102A45] text-white uppercase text-[10px] font-bold tracking-wider">
            <tr>
              <th className="p-3 w-10 text-center">
                <input type="checkbox" onChange={toggleSelectAll} checked={selectedUsers.length === filteredUsers.length && filteredUsers.length > 0} className="rounded accent-[#102A45]" />
              </th>
              <th className="p-3">CORREO ELECTRÓNICO</th>
              <th className="p-3">CARRERA</th>
              <th className="p-3">ESTADO DE ENVÍO</th>
              <th className="p-3">RESPUESTA</th>
              <th className="p-3 text-right">ACCIONES</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {filteredUsers.map((u) => {
              const isSelected = selectedUsers.includes(u.id);
              return (
                <tr key={u.id} className={`transition ${isSelected ? 'bg-[#EEF4FC]' : 'hover:bg-slate-50'}`}>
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
                        <span className="bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded-full text-[10px]">Enviado</span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{u.sendDate}</div>
                      </div>
                    )}
                    {u.sendStatus === 'Sin enviar' && (
                      <div>
                        <span className="bg-amber-100 text-amber-900 font-semibold px-2 py-0.5 rounded-full text-[10px]">Sin enviar</span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{u.sendDate}</div>
                      </div>
                    )}
                    {u.sendStatus === 'Rebotado' && (
                      <div>
                        <span className="bg-rose-100 text-rose-800 font-semibold px-2 py-0.5 rounded-full text-[10px]">Rebotado</span>
                        <div className="text-[10px] text-slate-400 mt-0.5">{u.sendDate}</div>
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    {u.responseStatus === 'Respondido' ? (
                      <div>
                        <div className="flex items-center gap-1 text-emerald-800 font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Respondido
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{u.responseDate}</div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-1 text-slate-500 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full border border-slate-400"></span> Sin responder
                        </div>
                        <div className={`text-[10px] mt-0.5 ${u.responseStatus === 'Rebotado' ? 'text-rose-600 font-bold' : u.responseDate.includes('Hace') ? 'text-amber-700 font-bold' : 'text-slate-400'}`}>
                          {u.responseDate}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {u.actionType === 'enviar' && (
                        <button className="bg-[#102A45] hover:bg-[#0A1E33] text-white px-2.5 py-1 rounded-lg font-semibold text-[11px]">Enviar</button>
                      )}
                      {u.actionType === 'reenviar' && (
                        <button className="bg-[#FFF9EA] border border-[#E0C078] text-[#7A5814] px-2.5 py-1 rounded-lg font-semibold text-[11px]">Reenviar</button>
                      )}
                      {u.actionType === 'corregir' && (
                        <button className="bg-rose-50 border border-rose-200 text-rose-700 px-2.5 py-1 rounded-lg font-semibold text-[11px]">Corregir correo</button>
                      )}
                      <button className="border border-slate-200 hover:bg-slate-100 p-1 rounded-lg text-slate-500">···</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}