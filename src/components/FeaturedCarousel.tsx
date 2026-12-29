import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import type { Product, Precios } from '../types';
import { ProductDetailModal } from './ProductDetailModal';

interface Props {
  products: Product[];
  addToCart: (product: Product, peso: keyof Precios, cantidad: number) => void;
  title?: string;
  subtitle?: string;
}

interface OfferProductItem {
  product: Product;
  tituloDisplay: string;
  precioReal: number;
  precioOriginal?: number;
  precioMayorista?: number;
  badgeLabel: string;
}

export function FeaturedCarousel({
  products,
  addToCart,
  title = "Productos Destacados de la Semana",
  subtitle = "Los frutos secos y mixes más pedidos con precios oficiales directos de origen."
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const isHoveredRef = useRef(false);
  const isInteractingRef = useRef(false);
  const isDraggingRef = useRef(false);
  const isModalOpenRef = useRef(false);
  const isManualSmoothRef = useRef(false);
  const didDragRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartScrollLeftRef = useRef(0);
  const fractionalAccRef = useRef(0);
  const resumeTimeoutRef = useRef<number | null>(null);
  const smoothTimeoutRef = useRef<number | null>(null);
  const addedTimeoutRef = useRef<number | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  // Estado para el modal de detalle / compra rápida al hacer clic en una tarjeta
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [agregadoId, setAgregadoId] = useState<number | null>(null);

  useEffect(() => {
    isModalOpenRef.current = Boolean(selectedProduct);
    if (selectedProduct) {
      fractionalAccRef.current = 0;
    }
  }, [selectedProduct]);

  useEffect(() => {
    return () => {
      if (resumeTimeoutRef.current) window.clearTimeout(resumeTimeoutRef.current);
      if (smoothTimeoutRef.current) window.clearTimeout(smoothTimeoutRef.current);
      if (addedTimeoutRef.current) window.clearTimeout(addedTimeoutRef.current);
    };
  }, []);

  // 1. Filtramos y preparamos los productos destacados respetando fielmente la base de datos de gestión
  const offerItems: OfferProductItem[] = useMemo(() => {
    if (!products || products.length === 0) return [];

    // Priorizamos los productos marcados dinámicamente en la base de gestión
    const dinamicos = products
      .filter((p) => Boolean(p.destacado_carrusel))
      .sort((a, b) => (a.orden_carrusel ?? 0) - (b.orden_carrusel ?? 0));

    const picked: Product[] = [...dinamicos];

    // Si aún no hay configurados en la base o hay menos de 4, completamos con los insignia de respaldo
    if (picked.length < 4) {
      const targetIds = [358, 5, 800, 7, 26, 22, 4, 400];
      for (const tid of targetIds) {
        const found = products.find((p) => p.id === tid);
        if (found && !picked.some((p) => p.id === found.id)) {
          picked.push(found);
        }
      }
    }

    // Si faltan, completar con los primeros del catálogo que tengan precio válido
    if (picked.length < 4) {
      for (const p of products) {
        if (!picked.some((item) => item.id === p.id) && ((p.precios.kg ?? 0) > 0 || (p.precios.unidad ?? 0) > 0)) {
          picked.push(p);
          if (picked.length >= 8) break;
        }
      }
    }

    return picked.map((product, idx) => {
      const esUnidad = product.tipoVenta === 'unidad';
      const precioBase = esUnidad
        ? (product.precios.unidad ?? product.precios.kg ?? 0)
        : (product.precios.kg ?? 0);

      // Si tiene precio de oferta promocional configurado en la base, lo aplicamos
      const tieneOferta = typeof product.precio_oferta === 'number' && product.precio_oferta > 0 && product.precio_oferta < precioBase;
      const precioReal = tieneOferta ? product.precio_oferta! : precioBase;
      const precioOriginal = tieneOferta ? precioBase : undefined;

      // Limpiamos y formateamos el nombre
      const nombreLimpio = product.nombre
        .replace(/2026/g, '')
        .replace(/Nacionales/gi, '')
        .replace(/Mariposa/gi, '')
        .trim();

      const tituloDisplay = nombreLimpio || product.nombre;

      // Precio mayorista por kilo/unidad si existe cargado (escala 5kg o 10kg)
      const precioMayorista = product.precios.cincoKg || product.precios.diezKg;

      const defaultBadges = ['🔥 MÁS PEDIDO', '⭐ DESTACADO', '🌿 SELECCIÓN', '✨ PREMIUM', '📦 MAYORISTA'];
      const badgeLabel = product.badge_carrusel?.trim() || defaultBadges[idx % defaultBadges.length];

      return {
        product,
        tituloDisplay,
        precioReal,
        precioOriginal,
        precioMayorista,
        badgeLabel,
      };
    });
  }, [products]);

  const repeatCount = offerItems.length < 6 ? 3 : 2;

  // Duplicamos los elementos para lograr un marquee horizontal infinito y sin cortes
  const marqueeItems = useMemo(() => {
    if (offerItems.length === 0) return [];
    const repeated: OfferProductItem[] = [];
    for (let i = 0; i < repeatCount; i += 1) {
      repeated.push(...offerItems);
    }
    return repeated;
  }, [offerItems, repeatCount]);

  // Helper para que modal y compra rápida reflejen siempre el precio promocional activo
  const getEffectiveProduct = useCallback((item: OfferProductItem): Product => {
    if (!item.precioOriginal || item.precioReal <= 0) {
      return item.product;
    }

    const esUnidad = item.product.tipoVenta === 'unidad';
    const escala: keyof Precios = esUnidad
      ? 'unidad'
      : (item.product.precios.kg ?? 0) > 0
      ? 'kg'
      : (Object.keys(item.product.precios) as Array<keyof Precios>).find(
          (k) => (item.product.precios[k] ?? 0) > 0
        ) || 'kg';

    return {
      ...item.product,
      precios: {
        ...item.product.precios,
        [escala]: item.precioReal,
      },
    };
  }, []);

  const handleQuickAdd = (item: OfferProductItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const effectiveProduct = getEffectiveProduct(item);
    const esUnidad = effectiveProduct.tipoVenta === 'unidad';
    const escala: keyof Precios = esUnidad
      ? 'unidad'
      : (effectiveProduct.precios.kg ?? 0) > 0
      ? 'kg'
      : (Object.keys(effectiveProduct.precios) as Array<keyof Precios>).find(
          (k) => (effectiveProduct.precios[k] ?? 0) > 0
        ) || 'kg';

    addToCart(effectiveProduct, escala, 1);
    setAgregadoId(effectiveProduct.id);
    if (addedTimeoutRef.current) window.clearTimeout(addedTimeoutRef.current);
    addedTimeoutRef.current = window.setTimeout(() => {
      setAgregadoId(null);
    }, 1400);
  };

  // Medición exacta del ancho de 1 ciclo completo usando offsets reales del DOM
  const getLoopWidth = useCallback((): number => {
    const el = trackRef.current;
    if (!el || offerItems.length === 0) return 0;
    const first = el.children[0] as HTMLElement | undefined;
    const secondSetFirst = el.children[offerItems.length] as HTMLElement | undefined;
    if (first && secondSetFirst) {
      const span = secondSetFirst.offsetLeft - first.offsetLeft;
      if (span > 0) return span;
    }
    return el.scrollWidth / repeatCount;
  }, [offerItems.length, repeatCount]);

  // 2. Loop continuo suave con acumulador sub-píxel y delta-time acotado
  useEffect(() => {
    const el = trackRef.current;
    if (!el || marqueeItems.length === 0) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) return;

    let animId: number;
    let lastTime: number | null = null;
    const pixelsPerSecond = 36;

    const step = (time: number) => {
      if (lastTime === null) lastTime = time;
      const delta = Math.min(Math.max((time - lastTime) / 1000, 0), 0.05);
      lastTime = time;

      if (
        !isHoveredRef.current &&
        !isInteractingRef.current &&
        !isDraggingRef.current &&
        !isModalOpenRef.current &&
        !isManualSmoothRef.current &&
        el
      ) {
        const loopWidth = getLoopWidth();
        if (loopWidth > 0 && el.scrollWidth > el.clientWidth + 2) {
          fractionalAccRef.current += pixelsPerSecond * delta;
          const wholePx = Math.trunc(fractionalAccRef.current);
          if (wholePx !== 0) {
            el.scrollLeft += wholePx;
            fractionalAccRef.current -= wholePx;
          }
          if (el.scrollLeft >= loopWidth) {
            el.scrollLeft -= loopWidth;
          }
        }
      }

      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [marqueeItems.length, getLoopWidth]);

  // Manejo de eventos táctiles para pausar durante el toque y reanudar tras 3 segundos
  const handleTouchStart = () => {
    isInteractingRef.current = true;
    fractionalAccRef.current = 0;
    if (resumeTimeoutRef.current) window.clearTimeout(resumeTimeoutRef.current);
  };

  const handleTouchEnd = () => {
    if (resumeTimeoutRef.current) window.clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = window.setTimeout(() => {
      isInteractingRef.current = false;
    }, 3000);
  };

  // Soporte real de arrastre con mouse en desktop
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    const el = trackRef.current;
    if (!el) return;

    isDraggingRef.current = true;
    didDragRef.current = false;
    dragStartXRef.current = e.clientX;
    dragStartScrollLeftRef.current = el.scrollLeft;
    fractionalAccRef.current = 0;
    setIsDragging(true);
    if (resumeTimeoutRef.current) window.clearTimeout(resumeTimeoutRef.current);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const el = trackRef.current;
    if (!el) return;

    const dx = e.clientX - dragStartXRef.current;
    if (Math.abs(dx) > 6) {
      didDragRef.current = true;
    }

    let nextScrollLeft = dragStartScrollLeftRef.current - dx;
    const loopWidth = getLoopWidth();

    if (loopWidth > 0) {
      if (nextScrollLeft < 0) {
        nextScrollLeft += loopWidth;
        dragStartXRef.current = e.clientX;
        dragStartScrollLeftRef.current = nextScrollLeft;
      } else if (nextScrollLeft >= loopWidth) {
        nextScrollLeft -= loopWidth;
        dragStartXRef.current = e.clientX;
        dragStartScrollLeftRef.current = nextScrollLeft;
      }
    }

    el.scrollLeft = nextScrollLeft;
  };

  const stopDragging = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsDragging(false);

    if (didDragRef.current) {
      window.setTimeout(() => {
        didDragRef.current = false;
      }, 0);
    }
  };

  // Wrap silencioso ante swipe manual en mobile cuando se acerca a los bordes
  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || isManualSmoothRef.current || isDraggingRef.current) return;

    const loopWidth = getLoopWidth();
    if (loopWidth <= 0) return;

    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 2) {
      el.scrollLeft -= loopWidth;
    } else if (isInteractingRef.current && el.scrollLeft <= 2) {
      el.scrollLeft += loopWidth;
    }
  };

  // Desplazamiento manual infinito mediante flechas de navegación
  const scrollManual = useCallback((direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;

    isInteractingRef.current = true;
    isManualSmoothRef.current = true;
    fractionalAccRef.current = 0;

    const card = el.querySelector<HTMLElement>('.offer-card');
    const styles = window.getComputedStyle(el);
    const gap = parseFloat(styles.columnGap || styles.gap) || 16;
    const stepOffset = card ? card.offsetWidth + gap : 260;
    const loopWidth = getLoopWidth();

    if (loopWidth > 0) {
      if (direction === 'left' && el.scrollLeft < stepOffset) {
        el.scrollLeft += loopWidth;
      } else if (direction === 'right' && el.scrollLeft + el.clientWidth + stepOffset >= el.scrollWidth) {
        el.scrollLeft -= loopWidth;
      }
    }

    const offset = direction === 'left' ? -stepOffset : stepOffset;
    el.scrollBy({ left: offset, behavior: 'smooth' });

    if (smoothTimeoutRef.current) window.clearTimeout(smoothTimeoutRef.current);
    smoothTimeoutRef.current = window.setTimeout(() => {
      isManualSmoothRef.current = false;
    }, 550);

    if (resumeTimeoutRef.current) window.clearTimeout(resumeTimeoutRef.current);
    resumeTimeoutRef.current = window.setTimeout(() => {
      isInteractingRef.current = false;
    }, 3500);
  }, [getLoopWidth]);

  if (offerItems.length === 0) return null;

  return (
    <>
      <section
        className="offers-carousel-section"
        aria-label="Carrusel continuo de productos destacados"
      >
        <div className="offers-carousel-container">
          {/* HEADER CENTRADO BOUTIQUE */}
          <div className="offers-carousel-header">
            <span className="offers-carousel-badge">
              <svg className="w-3.5 h-3.5 text-[#a8610d] fill-current shrink-0" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.955a1 1 0 00.95.69h4.158c.969 0 1.371 1.24.588 1.81l-3.364 2.444a1 1 0 00-.364 1.118l1.286 3.955c.3.921-.755 1.688-1.538 1.118l-3.364-2.444a1 1 0 00-1.175 0l-3.364 2.444c-.783.57-1.838-.197-1.538-1.118l1.286-3.955a1 1 0 00-.364-1.118L2.067 9.382c-.783-.57-.38-1.81.588-1.81h4.158a1 1 0 00.95-.69l1.286-3.955Z" />
              </svg>
              Selección Exclusiva de la Semana
            </span>
            <h2 className="offers-carousel-title">{title}</h2>
            <p className="offers-carousel-subtitle">{subtitle}</p>
          </div>

          {/* CONTENEDOR DEL TRACK CON FLECHAS FLOTANTES */}
          <div
            className="offers-carousel-wrapper"
            onMouseEnter={() => {
              isHoveredRef.current = true;
              fractionalAccRef.current = 0;
            }}
            onMouseLeave={() => {
              isHoveredRef.current = false;
              stopDragging();
            }}
          >
            {/* Flecha Izquierda Desktop */}
            <button
              type="button"
              className="offers-nav-arrow offers-nav-arrow--prev"
              onClick={() => scrollManual('left')}
              aria-label="Ver productos anteriores"
            >
              ‹
            </button>

            {/* TRACK DESLIZABLE INFINITO */}
            <div
              className={`offers-carousel-track ${isDragging ? 'offers-carousel-track--dragging' : ''}`}
              ref={trackRef}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchEnd}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={stopDragging}
              onScroll={handleTrackScroll}
            >
              {marqueeItems.map((item, idx) => (
                <article
                  key={`${item.product.id}-${idx}`}
                  className="offer-card"
                  onClick={() => {
                    if (didDragRef.current) {
                      didDragRef.current = false;
                      return;
                    }
                    setSelectedProduct(getEffectiveProduct(item));
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedProduct(getEffectiveProduct(item));
                    }
                  }}
                  aria-label={`${item.tituloDisplay} a $${item.precioReal.toLocaleString('es-AR')}`}
                >
                  {/* TAG FLOTANTE DE LA SEMANA */}
                  <div className="offer-card-ribbon">
                    <span className="offer-ribbon-text">{item.badgeLabel}</span>
                  </div>

                  {/* IMAGEN CENTRAL */}
                  <div className="offer-card-image-box">
                    <img
                      src={item.product.imagen || '/assets/Flyer-mix-point.png'}
                      alt={item.product.nombre}
                      className="offer-card-img"
                      loading="eager"
                      decoding="async"
                      draggable={false}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/assets/Flyer-mix-point.png';
                      }}
                    />
                  </div>

                  {/* CUERPO INFERIOR CON TÍTULO Y PRECIOS */}
                  <div className="offer-card-footer">
                    <h3 className="offer-card-title" title={item.tituloDisplay}>
                      {item.tituloDisplay}
                    </h3>

                    <div className="offer-card-price-pill">
                      {item.precioOriginal && (
                        <span style={{ textDecoration: 'line-through', opacity: 0.6, fontSize: '0.82em', marginRight: 5 }}>
                          ${item.precioOriginal.toLocaleString('es-AR')}
                        </span>
                      )}
                      <span className="offer-price-current">
                        ${item.precioReal.toLocaleString('es-AR')}
                      </span>
                      <span className="offer-price-unit-tag">
                        {item.product.tipoVenta === 'unidad' ? 'c/u' : 'x kg'}
                      </span>
                    </div>

                    {item.precioMayorista && item.precioMayorista < item.precioReal && (
                      <span className="offer-card-wholesale-hint">
                        Bulto: ${item.precioMayorista.toLocaleString('es-AR')}{item.product.tipoVenta === 'unidad' ? ' c/u' : '/kg'}
                      </span>
                    )}

                    {/* BOTONES DE COMPRA Y OPCIONES */}
                    <div className="offer-card-actions">
                      <button
                        type="button"
                        className={`offer-btn-add ${agregadoId === item.product.id ? 'offer-btn-add--added' : ''}`}
                        onClick={(e) => handleQuickAdd(item, e)}
                        disabled={agregadoId === item.product.id}
                        aria-label={`Agregar ${item.tituloDisplay} al carrito`}
                      >
                        {agregadoId === item.product.id ? (
                          <>
                            <span className="btn-add-check" aria-hidden="true">✓</span>
                            <span>¡Agregado!</span>
                          </>
                        ) : (
                          <>
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <circle cx="9" cy="21" r="1" />
                              <circle cx="20" cy="21" r="1" />
                              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                            </svg>
                            <span>Agregar al carrito</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        className="offer-btn-detail"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedProduct(getEffectiveProduct(item));
                        }}
                      >
                        Ver opciones / bulto →
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Flecha Derecha Desktop */}
            <button
              type="button"
              className="offers-nav-arrow offers-nav-arrow--next"
              onClick={() => scrollManual('right')}
              aria-label="Ver siguientes productos"
            >
              ›
            </button>
          </div>

          {/* INDICADOR DE INTERACCIÓN MÓVIL Y DESKTOP */}
          <div className="offers-carousel-footer-note">
            <span className="offers-footer-hint">
              <span className="offers-pulse-icon" aria-hidden="true" />
              Deslizá o hacé clic sobre cualquier producto para comprar o ver opciones mayoristas
            </span>
          </div>
        </div>
      </section>

      {/* MODAL DE DETALLE Y COMPRA RÁPIDA AL CLICKEAR CUALQUIER TARJETA */}
      {selectedProduct && (
        <ProductDetailModal
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          addToCart={addToCart}
        />
      )}
    </>
  );
}
