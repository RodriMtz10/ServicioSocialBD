export default function Header() {
  return (
    <header className="bg-[#102A45] text-white shadow-md border-b-4 border-[#D9A74A]">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        
        {/* Superior Izquierda: Logo SGI */}
        <div className="flex items-center gap-3">
          <div className="bg-[#1D3B5E] text-white font-bold px-2.5 py-1 rounded text-sm tracking-wider">
            SGI
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight">Sistema Integral de Gestión</h1>
            <p className="text-[11px] text-slate-300">Panel de Automatización y Control de Encuestas</p>
          </div>
        </div>

        {/* Superior Derecha: Logo TecNM / IT Morelia */}
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold">Instituto Tecnológico de Morelia</p>
            <p className="text-[10px] text-slate-300">Tecnológico Nacional de México</p>
          </div>
          <div className="bg-[#D9A74A] text-[#102A45] font-extrabold text-xs px-2.5 py-1.5 rounded">
            ITM
          </div>
          <button
            onClick={() => window.location.href = '/login'}
            className="bg-[#2A65C7] hover:bg-[#2051A3] text-xs text-white font-semibold px-4 py-2 rounded-lg transition"
          >
            Cerrar sesión
          </button>
        </div>

      </div>
    </header>
  );
}