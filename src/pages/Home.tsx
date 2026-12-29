import { useState, useEffect, useMemo, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useCartContext } from '../context/CartContext';
import { HeroSlider } from '../components/HeroSlider';
import { ProductCard } from '../components/ProductCard';
import { FeaturedCarousel } from '../components/FeaturedCarousel';
import { GoogleReviewsSection } from '../components/GoogleReviewsSection';
import { normalizarTexto, coincideBusqueda } from '../utils/slug';
import { WHATSAPP_NUMERO, WHATSAPP_DISPLAY } from '../config/constants';

const CATEGORIAS_RAPIDAS = [
  'Todos',
  'Frutos Secos',
  'Mixes',
  'Semillas',
  'Cereales',
  'Repostería',
  'Legumbres',
  'Herboristería',
  'Aceites'
];

interface BeneficioMayorista {
  id: string;
  titulo: string;
  descripcion: string;
  icono: ReactNode;
}

const BENEFICIOS_MAYORISTAS: BeneficioMayorista[] = [
  {
    id: 'sin-minimo',
    titulo: 'Sin Compra Mínima',
    descripcion: 'Precios mayoristas directos',
    icono: (
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <path d="m3.3 7 8.7 5 8.7-5" />
        <path d="M12 22V12" />
      </svg>
    ),
  },
  {
    id: 'contra-entrega',
    titulo: 'Pago Contra Entrega',
    descripcion: 'Abonás en puerta al recibir',
    icono: (
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect width="20" height="12" x="2" y="6" rx="2" />
        <circle cx="12" cy="12" r="2.25" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    ),
  },
  {
    id: 'sin-sena',
    titulo: 'Sin Seña Previa',
    descripcion: 'Cero adelantos para tu local',
    icono: (
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    id: 'envios-dia',
    titulo: 'Envíos en el Día',
    descripcion: 'Reparto propio CABA y GBA',
    icono: (
      <svg
        className="w-5 h-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
        <path d="M15 18H9" />
        <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
        <circle cx="17" cy="18" r="2" />
        <circle cx="7" cy="18" r="2" />
      </svg>
    ),
  },
];

export function Home() {
  const { products, loading } = useProducts();
  const { addToCart } = useCartContext();
  const navigate = useNavigate();

  const [categoriaActiva, setCategoriaActiva] = useState('Todos');
  const [filtroTexto, setFiltroTexto] = useState('');

  useEffect(() => {
    document.title = 'Mix Point | Distribuidora Mayorista de Frutos Secos y Alimentos Naturales';
  }, []);

  // Filtrado reactivo y ordenamiento por los más pedidos de la tienda
  const productosFiltrados = useMemo(() => {
    const catNorm = normalizarTexto(categoriaActiva);

    return products
      .filter((p) => {
        const matchCat =
          categoriaActiva === 'Todos' ||
          (p.categoria && normalizarTexto(p.categoria).includes(catNorm));

        const matchTexto = coincideBusqueda(
          `${p.nombre} ${p.categoria || ''} ${p.descripcion || ''} ${p.codigo || ''}`,
          filtroTexto
        );

        return matchCat && matchTexto;
      })
      .sort((a, b) => {
        const pedidosDiff = (b.total_pedidos ?? 0) - (a.total_pedidos ?? 0);
        if (pedidosDiff !== 0) return pedidosDiff;

        const cantidadDiff = (b.total_cantidad_pedida ?? 0) - (a.total_cantidad_pedida ?? 0);
        if (cantidadDiff !== 0) return cantidadDiff;

        const destacadoDiff =
          Number(Boolean(b.destacado_carrusel)) - Number(Boolean(a.destacado_carrusel));
        if (destacadoDiff !== 0) return destacadoDiff;

        return a.nombre.localeCompare(b.nombre, 'es');
      });
  }, [products, categoriaActiva, filtroTexto]);

  // Tomamos los primeros 12 para la vista rápida de la Home
  const productosMuestra = productosFiltrados.slice(0, 12);

  const handleVerMas = () => {
    const params = new URLSearchParams();
    if (categoriaActiva !== 'Todos') params.set('categoria', categoriaActiva);
    if (filtroTexto.trim()) params.set('buscar', filtroTexto.trim());
    navigate(`/catalogo?${params.toString()}`);
  };

  return (
    <div className="w-full bg-white font-sans text-gray-900">
      {/* 1. SLIDER PRINCIPAL DE CAMPAÑA (HERO SLIDER - FULL-WIDTH) */}
      <HeroSlider />

      {/* 2. BARRA DE BENEFICIOS MAYORISTAS */}
      <section
        aria-label="Beneficios mayoristas Mix Point"
        className="w-full bg-[#FAF8F5] border-y border-[#E6DFD3] py-6 md:py-7 px-4 sm:px-6"
      >
        <div className="max-w-7xl mx-auto rounded-2xl border border-[#E6DFD3] bg-[#E8E1D5] shadow-[0_8px_28px_rgba(22,51,39,0.06)] overflow-hidden grid grid-cols-2 lg:grid-cols-4 gap-px">
          {BENEFICIOS_MAYORISTAS.map((beneficio) => (
            <div
              key={beneficio.id}
              className="group relative flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 bg-white hover:bg-[#FDFBF7] px-4 py-4 sm:px-5 sm:py-5 lg:px-6 transition-colors duration-200"
            >
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#1B4332] to-[#265A43] text-[#ECF4E2] group-hover:from-[#76A33E] group-hover:to-[#5C8030] group-hover:text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(27,67,50,0.16)] ring-1 ring-[#1B4332]/10 transition-all duration-300 group-hover:-translate-y-0.5">
                {beneficio.icono}
              </div>

              <div className="min-w-0">
                <h3 className="text-xs sm:text-[13px] lg:text-sm font-extrabold text-[#163327] tracking-[0.02em] uppercase leading-snug m-0">
                  {beneficio.titulo}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#5E5850] leading-snug mt-0.5 m-0">
                  {beneficio.descripcion}
                </p>
              </div>

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-5 bottom-0 h-[2px] rounded-full bg-[#76A33E] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center"
              />
            </div>
          ))}
        </div>
      </section>

      {/* 3. CARRUSEL DE OFERTAS & MÁS VENDIDOS */}
      {!loading && products.length > 0 && (
        <div className="py-4 bg-white">
          <FeaturedCarousel
            products={products}
            addToCart={addToCart}
            title="Los Mixes y Productos que Más Rotan"
            subtitle="Precios preferenciales por kilogramo y bulto cerrado con entrega inmediata."
          />
        </div>
      )}

      {/* 4. SECCIÓN DE CATÁLOGO DIRECTO DE PRODUCTOS CON FILTROS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-4 border-b border-[#E6DFD3]">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#76A33E]/12 text-[#5c8030] text-xs font-bold uppercase tracking-wider mb-2">
              <span className="w-2 h-2 rounded-full bg-[#76A33E] animate-pulse" />
              Catálogo Mayorista Mix Point
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-[#163327] tracking-tight">
              Nuestros Productos por Mayor
            </h2>
            <p className="text-sm md:text-base text-[#5E5850] mt-1">
              Ordenados por los más pedidos de nuestra tienda. Seleccioná el formato que necesitás (1kg, 5kg, 10kg, 25kg) y agregalo directo a tu pedido.
            </p>
          </div>

          {/* Buscador Integrado en la Grilla */}
          <div className="w-full md:w-72">
            <div className="relative">
              <input
                type="text"
                value={filtroTexto}
                onChange={(e) => setFiltroTexto(e.target.value)}
                placeholder="Filtrar por nombre..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF8F5] text-[#163327] rounded-lg border border-[#E6DFD3] focus:border-[#1B4332] focus:outline-none focus:bg-white transition-colors"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7a7268] pointer-events-none" aria-hidden="true">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        {/* Píldoras de Categorías */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 scrollbar-thin">
          {CATEGORIAS_RAPIDAS.map((cat) => {
            const isSelected = categoriaActiva === cat;
            return (
              <button
                key={cat}
                onClick={() => setCategoriaActiva(cat)}
                className={`whitespace-nowrap px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all duration-150 ${
                  isSelected
                    ? 'bg-[#1B4332] text-white border border-[#1B4332] shadow-sm scale-[1.02]'
                    : 'bg-[#FAF8F5] text-[#3d3730] border border-[#E6DFD3] hover:border-[#1B4332] hover:text-[#1B4332]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Grilla de Productos */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="inline-block w-8 h-8 border-4 border-[#E6DFD3] border-t-[#1B4332] rounded-full animate-spin mb-3" />
            <p className="text-sm text-[#5E5850]">Cargando catálogo mayorista actualizado...</p>
          </div>
        ) : productosMuestra.length > 0 ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {productosMuestra.map((p) => (
                <ProductCard key={p.id} product={p} addToCart={addToCart} />
              ))}
            </div>

            {/* Botón Ver Más Productos */}
            <div className="mt-12 text-center">
              <button
                onClick={handleVerMas}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-[#1B4332] hover:bg-[#76A33E] text-white font-bold text-sm md:text-base transition-all duration-200 shadow-md hover:scale-105"
              >
                <span>Ver catálogo completo ({products.length} productos)</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </>
        ) : (
          <div className="py-16 text-center bg-[#FAF8F5] rounded-2xl border border-[#E6DFD3]">
            <div className="w-12 h-12 rounded-2xl bg-white border border-[#E6DFD3] text-[#1B4332] flex items-center justify-center mx-auto mb-3 shadow-sm" aria-hidden="true">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
                <path d="M8 11h6" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-[#163327]">No encontramos productos en esta búsqueda</h3>
            <p className="text-xs text-[#5E5850] mt-1 mb-4">
              Probá seleccionando otra categoría o limpiando el filtro.
            </p>
            <button
              onClick={() => {
                setCategoriaActiva('Todos');
                setFiltroTexto('');
              }}
              className="px-4 py-2 bg-[#1B4332] hover:bg-[#76A33E] text-white text-xs font-bold rounded-lg transition-colors"
            >
              Restablecer filtros
            </button>
          </div>
        )}
      </section>

      {/* 5. RESEÑAS REALES DE GOOGLE */}
      <GoogleReviewsSection />

      {/* 6. SECCIÓN B2B: ABASTECIMIENTO A DIETÉTICAS, GASTRONOMÍA & COMERCIOS */}
      <section className="w-full bg-[#1b2e24] text-white py-14 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#76A33E]/30 text-[#a3d968] text-xs font-bold uppercase tracking-wider mb-4">
              Atención Comercial Directa
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
              Abastecemos tu dietética, fábrica de alfajores, panadería o restaurante
            </h2>
            <p className="text-gray-300 mt-4 text-base leading-relaxed">
               Te ofrecemos lista de precios mayorista actualizada semanalmente, trazabilidad de lotes y entregas coordinadas sin seña previa.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <a
                href={`https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(
                  '¡Hola Mix Point! Tengo un comercio y quisiera recibir la lista de precios mayorista por bulto cerrado.'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#76A33E] hover:bg-[#689136] text-white font-bold rounded-xl shadow-lg transition-all text-sm md:text-base"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.699c.97.53 1.767.818 2.796.818 3.182 0 5.768-2.587 5.769-5.766.001-3.182-2.585-5.804-5.77-5.804zm8.468 5.766c0 4.673-3.799 8.469-8.468 8.469-.99 0-1.953-.18-2.85-.512l-5.181 1.359 1.385-5.059c-.43-.96-.665-2.02-.665-3.12 0-4.673 3.799-8.47 8.468-8.47 4.67 0 8.469 3.797 8.469 8.47z" />
                  <path d="M17.507 14.307l-.009.075c-.301 1.026-1.157 1.64-1.908 1.716-.751.077-1.46-.226-2.394-.601-1.341-.539-2.518-1.522-3.32-2.734-.803-1.213-.882-2.183-.585-2.614.298-.432.744-.576 1.06-.576.315 0 .524.015.65.04.148.03.242.067.337.293.118.283.473 1.155.513 1.238.04.083.067.18.014.286-.053.105-.08.172-.158.263-.079.09-.165.2-.236.269-.079.076-.162.158-.07.316.092.158.408.673.875 1.088.601.534 1.107.7 1.265.778.158.079.251.066.345-.043.094-.109.404-.47.512-.63.109-.161.217-.135.365-.08.148.054.937.442 1.097.521.161.08.268.12.308.188.04.068.04.394-.26 1.42z" />
                </svg>
                <span>Solicitar Lista Mayorista ({WHATSAPP_DISPLAY})</span>
              </a>

              <Link
                to="/contacto"
                className="inline-flex items-center justify-center px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl border border-white/20 transition-all text-sm md:text-base"
              >
                Formulario de Contacto
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
              <div className="w-10 h-10 rounded-xl bg-[#76A33E]/20 border border-[#a3d968]/25 text-[#c7e69b] flex items-center justify-center mb-3" aria-hidden="true">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </div>
              <h4 className="font-bold text-base text-white">Nueces & Almendras</h4>
              <p className="text-xs text-gray-300 mt-1">
                Chandler Extra Light, Guara y Nonpareil de origen mendocino y chileno.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
              <div className="w-10 h-10 rounded-xl bg-[#76A33E]/20 border border-[#a3d968]/25 text-[#c7e69b] flex items-center justify-center mb-3" aria-hidden="true">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                  <path d="m3.3 7 8.7 5 8.7-5" />
                  <path d="M12 22V12" />
                </svg>
              </div>
              <h4 className="font-bold text-base text-white">Mixes a Granel</h4>
              <p className="text-xs text-gray-300 mt-1">
                Elaboración artesanal propia con máxima rotación para tu mostrador.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
              <div className="w-10 h-10 rounded-xl bg-[#76A33E]/20 border border-[#a3d968]/25 text-[#c7e69b] flex items-center justify-center mb-3" aria-hidden="true">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 22 16 8" />
                  <path d="M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z" />
                  <path d="M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z" />
                  <path d="M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z" />
                  <path d="M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z" />
                </svg>
              </div>
              <h4 className="font-bold text-base text-white">Semillas & Harinas</h4>
              <p className="text-xs text-gray-300 mt-1">
                Chía, lino, sésamo, harina de almendras y avena tradicional pura.
              </p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm">
              <div className="w-10 h-10 rounded-xl bg-[#76A33E]/20 border border-[#a3d968]/25 text-[#c7e69b] flex items-center justify-center mb-3" aria-hidden="true">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="16" height="20" x="4" y="2" rx="2" />
                  <path d="M4 9h16M4 15h16M10 2v20M14 2v20" />
                </svg>
              </div>
              <h4 className="font-bold text-base text-white">Chocolates & Drops</h4>
              <p className="text-xs text-gray-300 mt-1">
                Chips semiamargos, cacao alcalino y materia prima para repostería.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
export default Home;
