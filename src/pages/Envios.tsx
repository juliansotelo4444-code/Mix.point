import { useEffect } from 'react';
import { PageCTA } from '../components/PageCTA';

export function Envios() {
  useEffect(() => {
    document.title = 'Envíos y Entregas a Todo el País | Mix Point';
  }, []);

  return (
    <>
      <div className="section-header">
        <span className="section-tag">Logística Eficiente</span>
        <h1 className="section-title" id="envios">Envíos y Entregas</h1>
        <p className="section-subtitle">
          Llegamos a tu comercio o domicilio en todo el país con la máxima rapidez y cuidado de la mercadería.
        </p>
      </div>

      <section className="envios-section">
        <div className="info-grid">
          <div className="info-card">
            <div className="w-12 h-12 rounded-xl mx-auto mb-3.5 bg-gradient-to-br from-[#1B4332] to-[#265A43] text-[#ECF4E2] flex items-center justify-center shadow-[0_4px_12px_rgba(27,67,50,0.16)]" aria-hidden="true">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                <path d="m3.3 7 8.7 5 8.7-5" />
                <path d="M12 22V12" />
              </svg>
            </div>
            <h3>Todo el País</h3>
            <p>Despachos al interior por Correo Argentino y Andreani con número de seguimiento online.</p>
          </div>

          <div className="info-card">
            <div className="w-12 h-12 rounded-xl mx-auto mb-3.5 bg-gradient-to-br from-[#1B4332] to-[#265A43] text-[#ECF4E2] flex items-center justify-center shadow-[0_4px_12px_rgba(27,67,50,0.16)]" aria-hidden="true">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                <path d="M15 18H9" />
                <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                <circle cx="17" cy="18" r="2" />
                <circle cx="7" cy="18" r="2" />
              </svg>
            </div>
            <h3>Zona Oeste</h3>
            <p>Entregas programadas según volumen y localidad.</p>
          </div>

          <div className="info-card">
            <div className="w-12 h-12 rounded-xl mx-auto mb-3.5 bg-gradient-to-br from-[#1B4332] to-[#265A43] text-[#ECF4E2] flex items-center justify-center shadow-[0_4px_12px_rgba(27,67,50,0.16)]" aria-hidden="true">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                <line x1="16" x2="16" y1="2" y2="6" />
                <line x1="8" x2="8" y1="2" y2="6" />
                <line x1="3" x2="21" y1="10" y2="10" />
                <path d="m9 16 2 2 4-4" />
              </svg>
            </div>
            <h3>Zona Norte</h3>
            <p>Reparto semanal fijo para dietéticas, comercios y pedidos familiares.</p>
          </div>

          <div className="info-card">
            <div className="w-12 h-12 rounded-xl mx-auto mb-3.5 bg-gradient-to-br from-[#1B4332] to-[#265A43] text-[#ECF4E2] flex items-center justify-center shadow-[0_4px_12px_rgba(27,67,50,0.16)]" aria-hidden="true">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <h3>Zona Sur y CABA</h3>
            <p>Logística propia coordinada directamente vía WhatsApp tras tu compra.</p>
          </div>
        </div>

        <div className="info-card info-card--guarantee" style={{ marginTop: '30px' }}>
          <div className="w-12 h-12 rounded-xl mx-auto mb-3.5 bg-gradient-to-br from-[#a8610d] to-[#c88a35] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(168,97,13,0.22)]" aria-hidden="true">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <h3>Garantía de Satisfacción 100%</h3>
          <p>
            Si algún producto no llega en óptimas condiciones o no cumple tus expectativas, te devolvemos el dinero sin complicaciones.
          </p>
        </div>
      </section>

      <PageCTA
        texto="¿Ya elegiste tus productos favoritos?"
        linkTexto="Ir al catálogo online"
        to="/catalogo"
      />
    </>
  );
}
