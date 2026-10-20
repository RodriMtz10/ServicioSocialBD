import './globals.css';

export const metadata = {
  title: 'Gestión de Formularios y Métricas',
  description: 'Sistema de envío de formularios y análisis de respuestas',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-slate-950 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}