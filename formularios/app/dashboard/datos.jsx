'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { importarUsuarios, listarUsuarios, resumenUsuarios, vaciarUsuarios } from '@/lib/servicios';

const DatosContext = createContext(null);

export function DatosProvider({ children }) {
  const [egresados, setEgresados] = useState([]);
  const [meta, setMeta] = useState(null);
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [errorGuardado, setErrorGuardado] = useState('');

  const recargar = useCallback(async () => {
    const [usuarios, resumen] = await Promise.all([listarUsuarios(), resumenUsuarios()]);
    setEgresados(usuarios.map((u) => ({ ...u, nombre: u.nombre || '', carrera: u.carrera || '' })));
    setMeta({ total: resumen.lista_actual, actualizadoEn: new Date().toISOString() });
  }, []);

  useEffect(() => {
    let activo = true;
    Promise.all([listarUsuarios(), resumenUsuarios()])
      .then(([usuarios, resumen]) => {
        if (!activo) return;
        setEgresados(usuarios.map((u) => ({ ...u, nombre: u.nombre || '', carrera: u.carrera || '' })));
        setMeta({ total: resumen.lista_actual, actualizadoEn: new Date().toISOString() });
      })
      .catch((error) => { if (activo) setErrorGuardado(error.message || 'No se pudo cargar la base de datos.'); })
      .finally(() => { if (activo) setCargandoDatos(false); });
    return () => { activo = false; };
  }, []);

  const importar = useCallback(async (archivo, modo) => {
    const resultado = await importarUsuarios(archivo, true, modo);
    await recargar();
    setMeta({ archivo: archivo.name, actualizadoEn: new Date().toISOString(), total: resultado.lista_actual });
    setErrorGuardado('');
    return { nuevos: resultado.nuevos, actualizados: resultado.actualizados, total: resultado.lista_actual };
  }, [recargar]);

  const vaciar = useCallback(async () => {
    try { await vaciarUsuarios(); await recargar(); setErrorGuardado(''); }
    catch (error) { setErrorGuardado(error.message || 'No se pudo vaciar la lista vigente.'); }
  }, [recargar]);

  const valor = useMemo(() => ({ egresados, meta, importar, vaciar, errorGuardado, cargandoDatos, recargar }),
    [egresados, meta, importar, vaciar, errorGuardado, cargandoDatos, recargar]);

  return <DatosContext.Provider value={valor}>{children}</DatosContext.Provider>;
}

export function useEgresados() {
  const contexto = useContext(DatosContext);
  if (!contexto) throw new Error('useEgresados debe usarse dentro de <DatosProvider>');
  return contexto;
}
