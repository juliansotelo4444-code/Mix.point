import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Props {
  texto: string;
  linkTexto: string;
  to: string;
  icono?: ReactNode;
}

// "¿Y ahora qué?" — se pone al final de cada página para que la
// navegación no termine en seco y empuje a seguir explorando el sitio.
export function PageCTA({ texto, linkTexto, to, icono }: Props) {
  return (
    <div className="page-cta">
      <span
        className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 text-[#f6c878] flex items-center justify-center shrink-0"
        aria-hidden="true"
      >
        {icono ?? (
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        )}
      </span>
      <div className="page-cta-body">
        <p>{texto}</p>
        <Link to={to} className="page-cta-link">{linkTexto} →</Link>
      </div>
    </div>
  );
}
