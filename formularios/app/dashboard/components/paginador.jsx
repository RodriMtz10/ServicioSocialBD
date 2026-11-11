'use client';

// Con miles de páginas no se dibujan todas: primera, última y las vecinas de la actual.
function ventana(actual, total) {
  const numeros = [...new Set([1, total, actual - 1, actual, actual + 1].filter((n) => n >= 1 && n <= total))].sort((a, b) => a - b);
  const salida = [];
  numeros.forEach((n, i) => {
    if (i > 0 && n - numeros[i - 1] > 1) salida.push(`…${n}`);
    salida.push(n);
  });
  return salida;
}

export default function Paginador({ pagina, total, porPagina, onCambiar, etiqueta = 'usuarios' }) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const desde = total === 0 ? 0 : (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/60 text-xs text-slate-600">
      <span>
        Mostrando {desde}–{hasta} de {total.toLocaleString('es-MX')} {etiqueta}
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onCambiar(pagina - 1)}
          disabled={pagina <= 1}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Anterior
        </button>
        {ventana(pagina, totalPaginas).map((p) =>
          typeof p === 'string' ? (
            <span key={p} className="px-1 text-slate-400" aria-hidden="true">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onCambiar(p)}
              aria-label={`Página ${p}`}
              aria-current={p === pagina ? 'page' : undefined}
              className={`min-w-8 h-8 px-2 rounded-lg font-semibold transition-colors ${
                p === pagina ? 'bg-[#102A45] text-white' : 'border border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              {p}
            </button>
          ),
        )}
        <button
          onClick={() => onCambiar(pagina + 1)}
          disabled={pagina >= totalPaginas}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}
