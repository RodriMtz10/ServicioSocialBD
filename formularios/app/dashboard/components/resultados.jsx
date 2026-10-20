'use client';

import { useState } from 'react';
import MetricCard from './metric';

export default function ResultadosTab() {
  const [careerFilterResult, setCareerFilterResult] = useState('Todas');

  return (
    <div className="space-y-6">
      {/* Filtros de Encabezado */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <label className="text-[10px] font-bold text-slate-400 block uppercase">Formulario</label>
              <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-800">
                <option>Satisfacción de servicios</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400 block uppercase">Periodo</label>
              <select className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700">
                <option>Todo el periodo</option>
              </select>
            </div>
            <span className="bg-slate-200 text-slate-600 text-[10px] font-bold px-2 py-1 rounded">Datos de ejemplo</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-400">Última sincronización: hace 8 min (Automática cada 15 min)</span>
            <button className="border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1">
              🔄 Sincronizar ahora
            </button>
            <button className="bg-[#102A45] hover:bg-[#0A1E33] text-white text-xs font-semibold px-4 py-1.5 rounded-lg flex items-center gap-1 shadow-2xs">
              📥 Exportar CSV
            </button>
          </div>
        </div>

        {/* Chips de filtro por carrera */}
        <div>
          <label className="text-[11px] font-semibold text-slate-500 block mb-2">Filtrar por carrera (puedes elegir varias)</label>
          <div className="flex flex-wrap gap-2">
            {['Todas', 'Ing. Sistemas Computacionales', 'Ing. Industrial', 'Ing. Gestión Empresarial', 'Ing. Electrónica', 'Ing. Mecánica', 'Ing. Civil', 'Arquitectura'].map((carrera) => (
              <button
                key={carrera}
                onClick={() => setCareerFilterResult(carrera)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  careerFilterResult === carrera
                    ? 'bg-[#102A45] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {carrera}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Métricas Resultados */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard title="RESPUESTAS RECIBIDAS" value="1,386" subtext="desde el 12 oct 2026" borderColor="border-l-[#102A45]" />
        <MetricCard title="TASA DE RESPUESTA" value="34%" subtext="1,386 de 4,074 entregados" borderColor="border-l-[#D9A74A]" />
        <MetricCard title="CORREOS ENTREGADOS" value="4,074" subtext="126 rebotados no cuentan" borderColor="border-l-[#2A65C7]" />
        <MetricCard title="POR RESPONDER" value="2,688" subtext="candidatos a recordatorio" borderColor="border-l-slate-400" />
      </div>

      {/* Gráficas Principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Tasa de respuesta por carrera */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Tasa de respuesta por carrera</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Respondidos sobre entregados. Indica qué tan representativos son los datos de cada carrera.</p>
          </div>
          <div className="space-y-3 pt-2">
            {[
              { name: 'Ing. Sistemas Computacionales', pct: 38, count: '312 de 820' },
              { name: 'Ing. Gestión Empresarial', pct: 38, count: '241 de 640' },
              { name: 'Ing. Industrial', pct: 34, count: '258 de 760' },
              { name: 'Ing. Electrónica', pct: 33, count: '177 de 540' },
              { name: 'Ing. Civil', pct: 31, count: '131 de 420' },
              { name: 'Ing. Mecánica', pct: 30, count: '150 de 500' },
              { name: 'Arquitectura', pct: 30, count: '117 de 394' },
            ].map((item) => (
              <div key={item.name} className="flex items-center text-xs gap-3">
                <span className="w-44 font-semibold text-slate-700 truncate">{item.name}</span>
                <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#2A65C7] rounded-full" style={{ width: `${item.pct * 2}%` }}></div>
                </div>
                <span className="w-24 text-right font-medium text-slate-500"><b>{item.pct}%</b> · {item.count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Respuestas por día */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Respuestas por día</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Línea de tiempo desde el lanzamiento del formulario.</p>
          </div>
          <div className="h-52 flex items-end justify-between gap-2 pt-6 px-4 border-b border-slate-100">
            {[
              { day: '12 oct', val: 94, height: '30%' },
              { day: '13 oct', val: 318, height: '100%' },
              { day: '14 oct', val: 241, height: '75%' },
              { day: '15 oct', val: 196, height: '60%' },
              { day: '16 oct', val: 172, height: '52%' },
              { day: '17 oct', val: 118, height: '36%' },
              { day: '18 oct', val: 126, height: '38%' },
              { day: '19 oct', val: 121, height: '37%' },
            ].map((bar) => (
              <div key={bar.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <span className="text-[10px] font-bold text-slate-600">{bar.val}</span>
                <div className="w-full bg-[#0D8A56] rounded-t-sm" style={{ height: bar.height }}></div>
                <span className="text-[10px] text-slate-400 mt-1">{bar.day}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Resultados por Pregunta */}
      <div className="space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 text-base">Resultados por pregunta</h3>
          <p className="text-xs text-slate-400 mt-0.5">Cada gráfica se genera según el tipo de pregunta y respeta el filtro de carrera.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Escala 1-5 */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded">Escala 1–5</span>
            <h4 className="font-bold text-slate-900 text-xs">¿Qué tan satisfecho estás?</h4>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-slate-900">3.9</span>
              <span className="text-[11px] text-slate-400">promedio · 1,386 respuestas</span>
            </div>
            <div className="h-32 flex items-end justify-between gap-2 pt-4">
              {[
                { num: '1', val: 56, h: '15%' },
                { num: '2', val: 100, h: '25%' },
                { num: '3', val: 230, h: '50%' },
                { num: '4', val: 480, h: '88%' },
                { num: '5', val: 520, h: '100%' },
              ].map((item) => (
                <div key={item.num} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] text-slate-500">{item.val}</span>
                  <div className="w-full bg-[#2A65C7] rounded-t-sm" style={{ height: item.h }}></div>
                  <span className="text-[10px] font-bold text-slate-600">{item.num}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Opción múltiple */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2 py-0.5 rounded">Opción múltiple</span>
            <h4 className="font-bold text-slate-900 text-xs">¿Qué servicio usas más?</h4>
            <div className="space-y-2.5 pt-2">
              {[
                { name: 'Biblioteca', pct: 36, count: 498 },
                { name: 'Servicios escolares', pct: 29, count: 402 },
                { name: 'Cafetería', pct: 19, count: 266 },
                { name: 'Centro de cómputo', pct: 11, count: 150 },
                { name: 'Otro', pct: 5, count: 70 },
              ].map((opt) => (
                <div key={opt.name} className="space-y-1">
                  <div className="flex justify-between text-[11px] font-medium">
                    <span className="text-slate-700">{opt.name}</span>
                    <span className="text-slate-500"><b>{opt.pct}%</b> · {opt.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#C98A16] rounded-full" style={{ width: `${opt.pct}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Comentarios */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3 flex flex-col justify-between">
            <div>
              <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded">Texto abierto</span>
              <h4 className="font-bold text-slate-900 text-xs mt-2">Comentarios</h4>
              <p className="text-[10px] text-slate-400 mb-3">412 comentarios · los más recientes</p>

              <div className="space-y-2 text-xs">
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <p className="text-slate-700">"La biblioteca podría abrir más horas en época de exámenes."</p>
                  <p className="text-[10px] text-slate-400 mt-1">Ing. Industrial · 19 oct</p>
                </div>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <p className="text-slate-700">"El trámite en servicios escolares es rápido, pero faltan ventanillas."</p>
                  <p className="text-[10px] text-slate-400 mt-1">Ing. Civil · 18 oct</p>
                </div>
              </div>
            </div>

            <button className="w-full border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold py-1.5 rounded-lg">
              Ver los 412 comentarios
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}