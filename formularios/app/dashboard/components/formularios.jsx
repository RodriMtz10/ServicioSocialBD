'use client';

export default function FormulariosTab({ onVerResultados }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Formularios</h2>
          <p className="text-xs text-slate-500 mt-0.5">Registra tus formularios de Google Forms. Solo uno puede estar activo a la vez.</p>
        </div>
        <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-1 rounded">Datos de ejemplo</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Tabla de Formularios */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#102A45] text-white uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3">FORMULARIO</th>
                  <th className="p-3">ESTADO</th>
                  <th className="p-3">PERIODO</th>
                  <th className="p-3">RESPUESTAS</th>
                  <th className="p-3 text-right">ACCIONES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr className="bg-emerald-50/40">
                  <td className="p-3">
                    <div className="font-bold text-slate-900">Satisfacción de servicios</div>
                    <div className="text-[10px] text-slate-400">Pregunta de filtro: Carrera</div>
                  </td>
                  <td className="p-3">
                    <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 w-max">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Activo
                    </span>
                  </td>
                  <td className="p-3 text-slate-500">12 oct 2026 – en curso</td>
                  <td className="p-3 font-bold text-slate-900">1,386</td>
                  <td className="p-3 text-right space-x-1">
                    <button onClick={onVerResultados} className="border border-slate-300 hover:bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[11px] font-semibold">
                      Ver resultados
                    </button>
                    <button className="bg-[#D9A74A] hover:bg-[#C59438] text-[#102A45] px-2.5 py-1 rounded-lg text-[11px] font-bold">
                      Cerrar
                    </button>
                  </td>
                </tr>

                <tr>
                  <td className="p-3">
                    <div className="font-bold text-slate-900">Evaluación de tutorías</div>
                    <div className="text-[10px] text-slate-400">Pregunta de filtro: Carrera</div>
                  </td>
                  <td className="p-3">
                    <span className="bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-full text-[10px]">Cerrado</span>
                  </td>
                  <td className="p-3 text-slate-500">14 sep – 28 sep 2026</td>
                  <td className="p-3 font-bold text-slate-900">1,102</td>
                  <td className="p-3 text-right space-x-1">
                    <button className="border border-slate-300 hover:bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg text-[11px] font-semibold">Ver resultados</button>
                    <button className="border border-slate-200 text-slate-400 px-2.5 py-1 rounded-lg text-[11px]">Archivar</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[10px] text-slate-400">
            ℹ Para activar otro formulario, primero cierra el que está activo.
          </p>
        </div>

        {/* Formulario de Registro */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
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