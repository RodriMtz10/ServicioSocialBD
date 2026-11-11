import './globals.css';

export const metadata = {
  title: 'Sistema de Seguimiento de Egresados · ITM',
  description: 'Seguimiento de egresados del Instituto Tecnológico de Morelia: envío de formularios y análisis de respuestas',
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