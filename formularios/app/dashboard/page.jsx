'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { DatosProvider, useEgresados } from './datos';
import Header from './components/header';
import BaseDatosTab from './components/base-datos';
import EnviosTab from './components/envios';
import ResultadosTab from './components/resultados';
import FormulariosTab from './components/formularios';

function Panel() {
  const { egresados } = useEgresados();
  const hayBase = egresados.length > 0;
  // Envíos siempre es la primera pestaña y la que se abre por defecto.
  const [activeTab, setActiveTab] = useState('envios');

  const pestanas = [
    { id: 'envios', texto: 'Envíos' },
    { id: 'base', texto: 'Base de datos', insignia: hayBase ? egresados.length.toLocaleString('es-MX') : null, alerta: !hayBase },
    { id: 'resultados', texto: 'Resultados' },
    { id: 'formularios', texto: 'Formularios' },
  ];

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-800 font-sans pb-12">
      {/* 1. Encabezado */}
      <Header />

      {/* 2. Menú Navegación de Pestañas */}
      <nav className="bg-white border-b border-slate-200 shadow-2xs" aria-label="Secciones del panel">
        <div className="max-w-7xl mx-auto px-6 flex gap-8">
          {pestanas.map((p) => {
            const activa = activeTab === p.id;
            return (
              <button
                key={p.id}
                onClick={() => setActiveTab(p.id)}
                aria-current={activa ? 'page' : undefined}
                className={`relative flex items-center gap-2 py-3 text-sm font-bold transition-colors duration-200 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:bg-[#D9A74A] after:transition-transform after:duration-300 ${
                  activa
                    ? 'text-[#102A45] after:scale-x-100'
                    : 'text-slate-500 hover:text-slate-800 after:scale-x-0 hover:after:scale-x-50'
                }`}
              >
                {p.texto}
                {p.insignia && (
                  <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-600">{p.insignia}</span>
                )}
                {p.alerta && (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" role="img" aria-label="Falta cargar la base de datos" />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 3. Contenido Dinámico según la Pestaña (la clave reinicia la animación al cambiar) */}
      <main key={activeTab} className="anim-entrada max-w-7xl mx-auto px-6 pt-6">
        {activeTab === 'base' && <BaseDatosTab onIrAEnvios={() => setActiveTab('envios')} />}
        {activeTab === 'envios' && (
          <EnviosTab onOpenFormularios={() => setActiveTab('formularios')} onIrABase={() => setActiveTab('base')} />
        )}
        {activeTab === 'resultados' && <ResultadosTab />}
        {activeTab === 'formularios' && <FormulariosTab />}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  const [verificado, setVerificado] = useState(false);
  const [errorConexion, setErrorConexion] = useState('');
  const [intento, setIntento] = useState(0);
  const router = useRouter();

  // Solo se muestra el panel si hay un token válido; si no, se manda al login.
  useEffect(() => {
    if (!localStorage.getItem('token')) {
      router.replace('/login');
      return;
    }
    let activo = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setErrorConexion('');
    api('/auth/yo')
      .then(() => {
        if (activo) setVerificado(true);
      })
      .catch((err) => {
        // Un token vencido ya redirige desde api(); aquí queda el caso de servidor caído.
        if (activo) setErrorConexion(err instanceof Error ? err.message : 'No se pudo conectar con el servidor');
      });
    return () => {
      activo = false;
    };
  }, [router, intento]);

  if (!verificado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6FA] px-4 text-slate-700">
        {errorConexion ? (
          <div className="max-w-sm text-center space-y-3">
            <p className="text-sm font-semibold text-slate-900">No se pudo verificar tu sesión</p>
            <p className="text-sm text-slate-500">{errorConexion}</p>
            <button
              onClick={() => setIntento((n) => n + 1)}
              className="bg-[#102A45] hover:bg-[#0A1E33] text-white text-sm font-semibold px-4 py-2 rounded-lg"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-500" role="status">Verificando sesión…</p>
        )}
      </div>
    );
  }

  return (
    <DatosProvider>
      <Panel />
    </DatosProvider>
  );
}
