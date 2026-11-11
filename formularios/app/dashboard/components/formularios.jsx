'use client';

export default function FormulariosTab() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Formularios</h2>
          <p className="text-xs text-slate-500 mt-0.5">Registra tus formularios de Google Forms. Solo uno puede estar activo a la vez.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Tabla de Formularios */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#102A45] text-white uppercase text-xs tracking-wider font-bold">
                <tr>
                  <th className="p-3">FORMULARIO</th>
                  <th className="p-3">ESTADO</th>
                  <th className="p-3">PERIODO</th>
                  <th className="p-3">RESPUESTAS</th>
                  <th className="p-3 text-right">ACCIONES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">Aún no hay formularios registrados. Usa el panel de la derecha para agregar el primero.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            Para activar otro formulario, primero cierra el que está activo.
          </p>
        </div>

        {/* Formulario de Registro */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs transition-shadow duration-200 hover:shadow-md space-y-4">
          <h3 className="font-bold text-slate-900 text-sm">Registrar formulario</h3>
          
          <div className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Nombre del formulario</label>
              <input type="text" placeholder="Ej. Satisfacción de servicios" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Enlace de Google Forms</label>
              <input type="text" placeholder="https://forms.gle/..." className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">ID de la hoja de respuestas (Google Sheets)</label>
              <input type="text" placeholder="Parte del enlace entre /d/ y /edit" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Pregunta usada para filtrar</label>
              <input type="text" defaultValue="Carrera" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800" />
              <p className="text-xs text-slate-500 mt-1">Debe ser un desplegable en el formulario para que el filtro sea confiable.</p>
            </div>

            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" defaultChecked className="mt-0.5 rounded accent-[#102A45]" />
              <span className="text-slate-700">
                <b>Prellenar el enlace con el correo de cada usuario</b>
                <span className="block text-xs text-slate-500">Permite saber quién respondió y enviar recordatorios solo a quienes faltan.</span>
              </span>
            </label>

            <div className="flex items-center gap-2 pt-2">
              <button className="w-1/2 border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold py-2 rounded-lg text-xs">
                Probar conexión
              </button>
              <button className="w-1/2 bg-[#102A45] hover:bg-[#0A1E33] text-white font-semibold py-2 rounded-lg text-xs shadow-2xs">
                Guardar formulario
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}