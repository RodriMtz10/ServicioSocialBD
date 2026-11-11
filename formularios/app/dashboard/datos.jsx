'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { combinar } from '@/lib/egresados';

// La base de egresados vive en el navegador (localStorage) mientras el backend no tenga
// endpoints de usuarios. Cuando existan, solo hay que cambiar `importar`, `vaciar` y la lectura inicial.
const CLAVE = 'sse_egresados_v1';
const VACIO = { egresados: [], meta: null };

function leerGuardado() {
  try {
    const dato = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    if (dato && Array.isArray(dato.egresados)) return { egresados: dato.egresados, meta: dato.meta ?? null };
  } catch {
    /* sin datos guardados o ilegibles */
  }
  return VACIO;
}

function guardarLocal(estado) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

const DatosContext = createContext(null);

export function DatosProvider({ children }) {
  const [estado, setEstado] = useState(() => (typeof window === 'undefined' ? VACIO : leerGuardado()));
  const [errorGuardado, setErrorGuardado] = useState('');

  const importar = useCallback(
    (validos, archivo, modo) => {
      const { lista, nuevos, actualizados } = combinar(estado.egresados, validos, modo);
      const siguiente = { egresados: lista, meta: { archivo, actualizadoEn: new Date().toISOString() } };
      setEstado(siguiente);
      setErrorGuardado(
        guardarLocal(siguiente)
          ? ''
          : 'No se pudo guardar la base en este navegador (sin espacio). Los datos se perderán al recargar la página.',
      );
      return { nuevos, actualizados, total: lista.length };
    },
    [estado],
  );

  const vaciar = useCallback(() => {
    setEstado(VACIO);
    setErrorGuardado('');
    try {
      localStorage.removeItem(CLAVE);
    } catch {
      /* nada que borrar */
    }
  }, []);

  const valor = useMemo(
    () => ({ egresados: estado.egresados, meta: estado.meta, importar, vaciar, errorGuardado }),
    [estado, importar, vaciar, errorGuardado],
  );

  return <DatosContext.Provider value={valor}>{children}</DatosContext.Provider>;
}

export function useEgresados() {
  const contexto = useContext(DatosContext);
  if (!contexto) throw new Error('useEgresados debe usarse dentro de <DatosProvider>');
  return contexto;
}
