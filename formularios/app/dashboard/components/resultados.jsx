'use client';

import { useMemo, useState } from 'react';
import MetricCard from './metric';
import { useEgresados } from '../datos';

export default function ResultadosTab() {
  const { egresados } = useEgresados();
  const carreras = useMemo(
    () => [...new Set(egresados.map((e) => e.carrera).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es')),
    [egresados],
  );

  // Lista vacía = "Todas". Se pueden elegir varias carreras a la vez.
  const [carrerasSel, setCarrerasSel] = useState([]);

  const toggleCarrera = (carrera) => {
    setCarrerasSel((prev) => (prev.includes(carrera) ? prev.filter((c) => c !== carrera) : [...prev, carrera]));
  };

  return (
    <div className="space-y-6">
      {/* Filtros de Encabezado */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs transition-shadow duration-200 hover:shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <label className="text-xs font-bold text-slate-400 block uppercase">Formulario</label>
              <select disabled className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-500">
                <option>Sin formularios</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button disabled className="border border-slate-300 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
              Sincronizar ahora
            </button>
            <button disabled className="bg-[#102A45] text-white text-xs font-semibold px-4 py-1.5 rounded-lg flex items-center gap-1 shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0 0l-4-4m4 4l4-4"/></svg>
              Exportar CSV
            </button>
          </div>
        </div>

        {/* Chips de filtro por carrera */}
        <div>
          <label className="text-xs font-semibold text-slate-500 block mb-2">Filtrar por carrera (puedes elegir varias)</label>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setCarrerasSel([])}
              aria-pressed={carrerasSel.length === 0}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                carrerasSel.length === 0
                  ? 'bg-[#102A45] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Todas
            </button>
            {carreras.length === 0 && <span className="text-xs text-slate-400">Las carreras aparecerán al cargar tu base de datos.</span>}
            {carreras.map((carrera) => {
              const activa = carrerasSel.includes(carrera);
              return (
                <button
                  key={carrera}
                  onClick={() => toggleCarrera(carrera)}
                  aria-pressed={activa}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    activa
                      ? 'bg-[#102A45] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {carrera}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Métricas Resultados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard retraso={0} title="RESPUESTAS RECIBIDAS" value="0" subtext="Sin formulario activo" borderColor="border-l-[#102A45]" />
        <MetricCard retraso={70} title="TASA DE RESPUESTA" value="0%" subtext="Respondidos sobre entregados" borderColor="border-l-[#D9A74A]" />
        <MetricCard retraso={140} title="CORREOS ENTREGADOS" value="0" subtext="Aún no hay envíos" borderColor="border-l-[#2A65C7]" />
        <MetricCard retraso={210} title="POR RESPONDER" value="0" subtext="Candidatos a recordatorio" borderColor="border-l-slate-400" />
      </div>

      {/* Gráficas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-2">
          <h3 className="font-bold text-slate-900 text-sm">Tasa de respuesta por carrera</h3>
          <p className="text-xs text-slate-400">Respondidos sobre entregados, por cada carrera.</p>
          <p className="text-xs text-slate-500 py-10 text-center">Sin datos todavía.</p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-2">
          <h3 className="font-bold text-slate-900 text-sm">Respuestas por día</h3>
          <p className="text-xs text-slate-400">Línea de tiempo desde el lanzamiento del formulario.</p>
          <p className="text-xs text-slate-500 py-10 text-center">Sin datos todavía.</p>
        </div>
      </div>

      {/* Resultados por pregunta */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-2">
        <h3 className="font-bold text-slate-900 text-base">Resultados por pregunta</h3>
        <p className="text-xs text-slate-400">Cada gráfica se genera según el tipo de pregunta y respeta el filtro de carrera.</p>
        <p className="text-xs text-slate-500 py-10 text-center">Registra un formulario y recibe respuestas para ver los resultados.</p>
      </div>
    </div>
  );
}
