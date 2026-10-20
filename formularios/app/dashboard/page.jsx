'use client';

import { useState } from 'react';
import Header from './components/header';
import EnviosTab from './components/envios';
import ResultadosTab from './components/resultados';
import FormulariosTab from './components/formularios';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('envios'); 
  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-800 font-sans pb-12">
      {/* 1. Encabezado */}
      <Header />

      {/* 2. Menú Navegación de Pestañas */}
      <nav className="bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-6 flex gap-8">
          <button
            onClick={() => setActiveTab('envios')}
            className={`py-3 text-xs font-bold transition border-b-2 ${
              activeTab === 'envios'
                ? 'border-[#D9A74A] text-[#102A45]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Envíos
          </button>
          <button
            onClick={() => setActiveTab('resultados')}
            className={`py-3 text-xs font-bold transition border-b-2 ${
              activeTab === 'resultados'
                ? 'border-[#D9A74A] text-[#102A45]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Resultados
          </button>
          <button
            onClick={() => setActiveTab('formularios')}
            className={`py-3 text-xs font-bold transition border-b-2 ${
              activeTab === 'formularios'
                ? 'border-[#D9A74A] text-[#102A45]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Formularios
          </button>
        </div>
      </nav>

      {/* 3. Contenido Dinámico según la Pestaña */}
      <main className="max-w-7xl mx-auto px-6 pt-6">
        {activeTab === 'envios' && <EnviosTab onOpenFormularios={() => setActiveTab('formularios')} />}
        {activeTab === 'resultados' && <ResultadosTab />}
        {activeTab === 'formularios' && <FormulariosTab onVerResultados={() => setActiveTab('resultados')} />}
      </main>
    </div>
  );
}