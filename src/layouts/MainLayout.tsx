import { Outlet, Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { CartButton } from '../components/CartButton';
import { CartModal } from '../components/CartModal';
import { ScrollToTop } from '../components/ScrollToTop';
import { ScrollRevealController } from '../components/ScrollRevealController';
import { WhatsAppFloat } from '../components/WhatsAppFloat';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { CartProvider } from '../context/CartContext';
import { WHATSAPP_NUMERO, WHATSAPP_DISPLAY } from '../config/constants';
import '../App.css';

export function MainLayout() {
  return (
    <CartProvider>
      <ScrollToTop />
      <ScrollRevealController />
      <div className="app-container">
        <Navbar />

        <main>
          <Outlet />
        </main>

        <footer
          className="pb-24 md:pb-8"
          style={{
            backgroundColor: 'var(--primary-green)',
            color: 'var(--text-white)',
            paddingTop: '50px',
            paddingLeft: '24px',
            paddingRight: '24px',
            marginTop: 'auto',
            borderTop: '1px solid var(--border-light)'
          }}
        >
          <div style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '36px',
            marginBottom: '40px'
          }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <img src="/assets/logo_mixpoint.png" alt="Mix Point" style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#fff' }} />
                <span style={{ fontFamily: 'var(--font-title)', fontSize: '1.4rem', fontWeight: 700, color: '#fff' }}>Mix Point</span>
              </div>
              <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '0.9rem', lineHeight: '1.6', margin: 0 }}>
                Distribuidora mayorista y minorista de frutos secos, cereales y alimentos naturales. Calidad prémium directo de productores.
              </p>
            </div>

            <div>
              <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.1rem', color: 'var(--accent-gold-on-dark, #f6c878)', margin: '0 0 14px' }}>Navegación</h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem' }}>
                <li><Link to="/" style={{ color: 'rgba(255,255,255,0.92)', textDecoration: 'none' }}>Inicio</Link></li>
                <li><Link to="/catalogo" style={{ color: 'rgba(255,255,255,0.92)', textDecoration: 'none' }}>Catálogo Mayorista & Minorista</Link></li>
                <li><Link to="/envios" style={{ color: 'rgba(255,255,255,0.92)', textDecoration: 'none' }}>Zonas de Envío</Link></li>
                <li><Link to="/contacto" style={{ color: 'rgba(255,255,255,0.92)', textDecoration: 'none' }}>Atención a Comercios</Link></li>
                <li><Link to="/nosotros" style={{ color: 'rgba(255,255,255,0.92)', textDecoration: 'none' }}>Nuestra Historia</Link></li>
                <li><Link to="/privacidad" style={{ color: 'var(--accent-gold-on-dark, #f6c878)', textDecoration: 'none', fontWeight: 600 }}>Política de Privacidad & Cookies</Link></li>
              </ul>
            </div>

            <div>
              <h4 style={{ fontFamily: 'var(--font-title)', fontSize: '1.1rem', color: 'var(--accent-gold-on-dark, #f6c878)', margin: '0 0 14px' }}>Contacto Directo</h4>
              <p className="flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.92)', fontSize: '0.9rem', margin: '0 0 10px' }}>
                <svg className="w-4 h-4 shrink-0 text-[#f6c878]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>Buenos Aires, Argentina</span>
              </p>
              <p className="flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.92)', fontSize: '0.9rem', margin: '0 0 10px' }}>
                <svg className="w-4 h-4 shrink-0 text-[#f6c878] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.699c.97.53 1.767.818 2.796.818 3.182 0 5.768-2.587 5.769-5.766.001-3.182-2.585-5.804-5.77-5.804zm8.468 5.766c0 4.673-3.799 8.469-8.468 8.469-.99 0-1.953-.18-2.85-.512l-5.181 1.359 1.385-5.059c-.43-.96-.665-2.02-.665-3.12 0-4.673 3.799-8.47 8.468-8.47 4.67 0 8.469 3.797 8.469 8.47z" />
                  <path d="M17.507 14.307l-.009.075c-.301 1.026-1.157 1.64-1.908 1.716-.751.077-1.46-.226-2.394-.601-1.341-.539-2.518-1.522-3.32-2.734-.803-1.213-.882-2.183-.585-2.614.298-.432.744-.576 1.06-.576.315 0 .524.015.65.04.148.03.242.067.337.293.118.283.473 1.155.513 1.238.04.083.067.18.014.286-.053.105-.08.172-.158.263-.079.09-.165.2-.236.269-.079.076-.162.158-.07.316.092.158.408.673.875 1.088.601.534 1.107.7 1.265.778.158.079.251.066.345-.043.094-.109.404-.47.512-.63.109-.161.217-.135.365-.08.148.054.937.442 1.097.521.161.08.268.12.308.188.04.068.04.394-.26 1.42z" />
                </svg>
                <span>WhatsApp: <a href={`https://wa.me/${WHATSAPP_NUMERO}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-gold-on-dark, #f6c878)', textDecoration: 'none', fontWeight: 600 }}>{WHATSAPP_DISPLAY}</a></span>
              </p>
              <p className="flex items-center gap-2" style={{ color: 'rgba(255,255,255,0.92)', fontSize: '0.9rem', margin: 0 }}>
                <svg className="w-4 h-4 shrink-0 text-[#f6c878]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
                </svg>
                <span>Instagram: <a href="https://www.instagram.com/mixpoint.frutossecos/" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent-gold-on-dark, #f6c878)', textDecoration: 'none', fontWeight: 600 }}>@mixpoint.frutossecos</a></span>
              </p>
            </div>
          </div>

          <div style={{
            borderTop: '1px solid rgba(255,255,255,0.18)',
            paddingTop: '20px',
            textAlign: 'center',
            fontSize: '0.82rem',
            color: 'rgba(255,255,255,0.8)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '12px'
          }}>
            <span>© {new Date().getFullYear()} Mix Point. Todos los derechos reservados. Alimentos naturales y frutos secos de máxima calidad.</span>
            <span>·</span>
            <Link to="/privacidad" style={{ color: 'var(--accent-gold-on-dark, #f6c878)', textDecoration: 'underline', fontWeight: 600 }}>
              Política de Privacidad y Cookies
            </Link>
          </div>
        </footer>

        {/* CONTROLES FLOTANTES DESKTOP */}
        <CartButton />
        <WhatsAppFloat />

        {/* NAVEGACIÓN INFERIOR EXCLUSIVA MÓVIL (TIPO APP) */}
        <MobileBottomNav />

        <CartModal />
      </div>
    </CartProvider>
  );
}