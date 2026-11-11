'use client';

import { useEffect, useRef, useState } from 'react';

// Coloca el logo oficial en formularios/public/logo-itm.png (fondo transparente si es posible).
// Mientras el archivo no exista, se muestra la insignia "ITM" como respaldo.
const LOGO_SRC = '/logo-itm.png';

export default function LogoITM({ tamano = 48, conFondo = false, className = '' }) {
  const [fallo, setFallo] = useState(false);
  const imgRef = useRef(null);

  // Si la imagen ya falló antes de que React enlazara onError (render del servidor), se detecta aquí.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const img = imgRef.current;
      if (img && img.complete && img.naturalWidth === 0) setFallo(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const caja = { width: tamano, height: tamano };

  if (fallo) {
    return (
      <div
        role="img"
        aria-label="Instituto Tecnológico de Morelia"
        style={{ ...caja, fontSize: Math.round(tamano * 0.3) }}
        className={`shrink-0 flex items-center justify-center rounded-lg bg-[#D9A74A] text-[#102A45] font-extrabold ${className}`}
      >
        ITM
      </div>
    );
  }

  return (
    <div
      style={caja}
      className={`shrink-0 flex items-center justify-center ${conFondo ? 'bg-white rounded-xl p-1.5 shadow-sm' : ''} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={LOGO_SRC}
        alt="Logo del Instituto Tecnológico de Morelia"
        onError={() => setFallo(true)}
        className="max-h-full max-w-full object-contain"
      />
    </div>
  );
}
