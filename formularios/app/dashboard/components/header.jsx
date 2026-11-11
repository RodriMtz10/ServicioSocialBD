'use client';

import { cerrarSesion } from '@/lib/api';
import LogoITM from '../../components/logo-itm';

export default function Header() {
  return (
    <header className="bg-[#102A45] text-white shadow-md border-b-4 border-[#D9A74A]">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        
        {/* Superior Izquierda: logo del ITM y nombre del sistema */}
        <div className="flex items-center gap-3">
          <LogoITM tamano={48} conFondo className="transition-transform duration-300 hover:scale-105" />
          <div>
            <h1 className="text-base font-bold leading-tight">Sistema de Seguimiento de Egresados</h1>
            <p className="text-xs text-slate-300">Panel de envío y análisis de encuestas</p>
          </div>
        </div>

        {/* Superior Derecha: institución y sesión */}
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold">Instituto Tecnológico de Morelia</p>
            <p className="text-xs text-slate-300">Tecnológico Nacional de México</p>
          </div>
          <button
            onClick={cerrarSesion}
            className="bg-[#2A65C7] hover:bg-[#2051A3] text-xs text-white font-semibold px-4 py-2 rounded-lg transition"
          >
            Cerrar sesión
          </button>
        </div>

      </div>
    </header>
  );
}
