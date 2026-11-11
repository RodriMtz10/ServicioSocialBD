'use client';

import { useEffect, useState } from 'react';

// Reconoce valores como "5,000", "34%" o "3.9" para animarlos contando desde cero.
const PATRON = /^([^\d-]*)(\d[\d,]*(?:\.\d+)?)([^\d]*)$/;

function ceroDe(valor) {
  const m = PATRON.exec(valor);
  return m ? `${m[1]}0${m[3]}` : valor;
}

function useContador(valor) {
  const texto = String(valor);
  const [mostrado, setMostrado] = useState(() => ceroDe(texto));

  useEffect(() => {
    const m = PATRON.exec(texto);
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf;

    if (!m || reducir) {
      raf = requestAnimationFrame(() => setMostrado(texto));
      return () => cancelAnimationFrame(raf);
    }

    const destino = parseFloat(m[2].replace(/,/g, ''));
    const decimales = (m[2].split('.')[1] ?? '').length;
    const conComas = m[2].includes(',');
    const inicio = performance.now();

    const paso = (ahora) => {
      const p = Math.min(1, (ahora - inicio) / 900);
      if (p < 1) {
        const n = (destino * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US', {
          minimumFractionDigits: decimales,
          maximumFractionDigits: decimales,
          useGrouping: conComas,
        });
        setMostrado(`${m[1]}${n}${m[3]}`);
        raf = requestAnimationFrame(paso);
      } else {
        setMostrado(texto);
      }
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [texto]);

  return mostrado;
}

export default function MetricCard({ title, value, subtext, borderColor, icon, retraso = 0 }) {
  const mostrado = useContador(value);

  return (
    <div
      style={{ animationDelay: `${retraso}ms` }}
      className={`anim-entrada bg-white p-4 rounded-xl border-l-4 ${borderColor} shadow-2xs border border-slate-100 flex justify-between items-start transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}
    >
      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{mostrado}</p>
        {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
      </div>
      {icon && <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
        {icon === 'users' && (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5-3.512M9 20H4v-2a3 3 0 015-3.512M12 11a4 4 0 100-8 4 4 0 000 8z"/></svg>
        )}
        {icon === 'mail' && (
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
        )}
        {icon === 'check' && (
          <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
        )}
        {icon === 'chart' && (
          <svg className="w-4 h-4 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
        )}
      </div>}
    </div>
  );
}
