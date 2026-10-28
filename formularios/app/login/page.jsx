'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const VALID_EMAIL = 'admin@morelia.tecnm.mx';
  const VALID_PASSWORD = 'sgi12345';

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (email.trim() === VALID_EMAIL && password === VALID_PASSWORD) {
      window.location.href = '/dashboard';
    } else {
      setError('Credenciales no válidas. Revisa tu correo y contraseña.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-xl shadow-xl p-8 border border-slate-200">
        
        {/* Encabezado Institucional */}
        <div className="text-center mb-6">
          <div className="inline-block p-3 rounded-full bg-[#102A45]/10 mb-3">
            <svg className="w-10 h-10 text-[#102A45]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m0 0h4m-4 0V11m0 0h4m-4 0H9" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-[#102A45]">Portal SGI - ITM</h1>
          <p className="text-slate-500 text-xs mt-1">Sistema Integral de Gestión de Encuestas</p>
        </div>

        {/* Mensaje de Error */}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-lg text-xs font-semibold mb-4 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Correo Institucional
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@morelia.tecnm.mx"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#102A45]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-[#102A45]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-[#102A45] hover:bg-[#0A1E33] text-white font-bold text-xs rounded-lg shadow-sm transition"
          >
            Iniciar Sesión
          </button>
        </form>

        <div className="mt-6 text-center border-t border-slate-100 pt-4">
          <p className="text-[10px] text-slate-400">
            Instituto Tecnológico de Morelia • SGI
          </p>
        </div>
      </div>
    </div>
  );
}