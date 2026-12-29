import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Product, Precios } from '../types';
import { calcularPrecioUnitario, getEscalaLabel } from '../utils/precios';
import { WHATSAPP_NUMERO } from '../config/constants';
import { useCartContext } from '../context/CartContext';

interface Props {
  product: Product | null;
  onClose: () => void;
  addToCart: (product: Product, peso: keyof Precios, cantidad: number) => void;
}

export function ProductDetailModal({ product, onClose, addToCart }: Props) {
  const navigate = useNavigate();
  const { setShowCart } = useCartContext();
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);

  // Escalas disponibles del producto
  const esPorUnidad = product?.tipoVenta === 'unidad';
  const escalasDisponibles = product
    ? (Object.keys(product.precios) as Array<keyof Precios>).filter(
        (k) => (product.precios[k] ?? 0) > 0
      )
    : [];

  const escalaInicial: keyof Precios = esPorUnidad
    ? 'unidad'
    : (product?.precios.kg ?? 0) > 0
    ? 'kg'
    : escalasDisponibles[0] || 'kg';

  const [pesoSeleccionado, setPesoSeleccionado] = useState<keyof Precios>(escalaInicial);

  // Manejo de tecla Escape y bloqueo de scroll
  useEffect(() => {
    if (!product) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const precioUnitario = calcularPrecioUnitario(product.precios, pesoSeleccionado);
  const precioTotal = precioUnitario * cantidad;
  const esOferta = Boolean(product.precio_oferta && product.precio_oferta > 0);

  const handleIncrementar = () => setCantidad((prev) => prev + 1);
  const handleDecrementar = () => setCantidad((prev) => (prev > 1 ? prev - 1 : 1));

  const handleAdd = () => {
    addToCart(product, pesoSeleccionado, cantidad);
    setAgregado(true);
    setTimeout(() => {
      setAgregado(false);
      onClose();
      setShowCart(true);
    }, 600);
  };

  const handleConsultarWhatsApp = () => {
    const escalaTexto = getEscalaLabel(pesoSeleccionado, product.tipoVenta);
    const mensaje = `Hola Mix Point! Me interesa la oferta de *${product.nombre}* (${escalaTexto}) x ${cantidad} unidad/es por un total de $${precioTotal.toLocaleString('es-AR')}. ¿Tienen stock disponible?`;
    window.open(`https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensaje)}`, '_blank');
  };

  const handleVerEnCatalogo = () => {
    onClose();
    navigate(`/catalogo?buscar=${encodeURIComponent(product.nombre)}`);
  };

  return (
    <div
      className="product-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Detalle de oferta de ${product.nombre}`}
    >
      <div
        className="product-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="product-modal-close-btn"
          onClick={onClose}
          aria-label="Cerrar ventana"
        >
          ✕
        </button>

        <div className="product-modal-grid">
          {/* FOTO DESTACADA */}
          <div className="product-modal-media">
            <span className="product-modal-badge-float inline-flex items-center gap-1.5">
              {esOferta ? (
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
                  <path d="M7 7h.01" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.955a1 1 0 00.95.69h4.158c.969 0 1.371 1.24.588 1.81l-3.364 2.444a1 1 0 00-.364 1.118l1.286 3.955c.3.921-.755 1.688-1.538 1.118l-3.364-2.444a1 1 0 00-1.175 0l-3.364 2.444c-.783.57-1.838-.197-1.538-1.118l1.286-3.955a1 1 0 00-.364-1.118L2.067 9.382c-.783-.57-.38-1.81.588-1.81h4.158a1 1 0 00.95-.69l1.286-3.955Z" />
                </svg>
              )}
              <span>{esOferta ? 'Oferta Destacada' : 'Producto Destacado'}</span>
            </span>
            <img
              src={product.imagen?.trim() || '/assets/Flyer-mix-point.png'}
              alt={product.nombre}
              className="product-modal-img"
              loading="eager"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.onerror = null;
                target.src = '/assets/Flyer-mix-point.png';
              }}
            />
          </div>

          {/* INFORMACIÓN Y ACCIONES */}
          <div className="product-modal-body">
            <div className="product-modal-header">
              <span className="product-modal-category">{product.categoria}</span>
              <h2 className="product-modal-title">{product.nombre}</h2>
              {product.descripcion && (
                <p className="product-modal-desc">{product.descripcion}</p>
              )}
            </div>

            {/* SELECTOR DE PRESENTACIÓN / ESCALA */}
            {escalasDisponibles.length > 1 && (
              <div className="product-modal-scale-selector">
                <label className="product-modal-label">Seleccioná Presentación:</label>
                <div className="product-modal-pills">
                  {escalasDisponibles.map((esc) => {
                    const label = getEscalaLabel(esc, product.tipoVenta);
                    const pUnit = calcularPrecioUnitario(product.precios, esc);
                    const isSelected = pesoSeleccionado === esc;
                    return (
                      <button
                        key={esc}
                        type="button"
                        className={`product-scale-pill ${isSelected ? 'product-scale-pill--active' : ''}`}
                        onClick={() => setPesoSeleccionado(esc)}
                      >
                        <span className="scale-pill-name">{label}</span>
                        <span className="scale-pill-price">${pUnit.toLocaleString('es-AR')}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* PRECIO REAL DEL PRODUCTO */}
            <div className="product-modal-price-box">
              <div className="product-modal-price-main">
                <span className="product-modal-current-price">
                  ${precioUnitario.toLocaleString('es-AR')}
                </span>
                <span className="product-modal-discount-tag">Precio Oficial</span>
              </div>
              <p className="product-modal-format-note">
                Presentación seleccionada: <strong>{getEscalaLabel(pesoSeleccionado, product.tipoVenta)}</strong>
              </p>
            </div>

            {/* CONTROL DE CANTIDAD Y TOTAL */}
            <div className="product-modal-qty-row">
              <div className="product-modal-qty-control">
                <button
                  type="button"
                  onClick={handleDecrementar}
                  className="product-modal-qty-btn"
                  aria-label="Restar una unidad"
                >
                  −
                </button>
                <span className="product-modal-qty-val">{cantidad}</span>
                <button
                  type="button"
                  onClick={handleIncrementar}
                  className="product-modal-qty-btn"
                  aria-label="Sumar una unidad"
                >
                  +
                </button>
              </div>

              <div className="product-modal-subtotal">
                <span className="subtotal-label">Subtotal:</span>
                <strong className="subtotal-value">${precioTotal.toLocaleString('es-AR')}</strong>
              </div>
            </div>

            {/* BOTONES DE COMPRA Y WHATSAPP */}
            <div className="product-modal-actions">
              <button
                type="button"
                className={`btn-modal-add-cart inline-flex items-center justify-center gap-2 ${agregado ? 'btn-modal-add-cart--added' : ''}`}
                onClick={handleAdd}
              >
                {agregado ? (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>¡Agregado al Carrito!</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="9" cy="21" r="1" />
                      <circle cx="20" cy="21" r="1" />
                      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                    </svg>
                    <span>Agregar al Carrito</span>
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn-modal-wa-cta inline-flex items-center justify-center gap-2"
                onClick={handleConsultarWhatsApp}
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0" aria-hidden="true">
                  <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.699c.97.53 1.767.818 2.796.818 3.182 0 5.768-2.587 5.769-5.766.001-3.182-2.585-5.804-5.77-5.804zm8.468 5.766c0 4.673-3.799 8.469-8.468 8.469-.99 0-1.953-.18-2.85-.512l-5.181 1.359 1.385-5.059c-.43-.96-.665-2.02-.665-3.12 0-4.673 3.799-8.47 8.468-8.47 4.67 0 8.469 3.797 8.469 8.47z" />
                  <path d="M17.507 14.307l-.009.075c-.301 1.026-1.157 1.64-1.908 1.716-.751.077-1.46-.226-2.394-.601-1.341-.539-2.518-1.522-3.32-2.734-.803-1.213-.882-2.183-.585-2.614.298-.432.744-.576 1.06-.576.315 0 .524.015.65.04.148.03.242.067.337.293.118.283.473 1.155.513 1.238.04.083.067.18.014.286-.053.105-.08.172-.158.263-.079.09-.165.2-.236.269-.079.076-.162.158-.07.316.092.158.408.673.875 1.088.601.534 1.107.7 1.265.778.158.079.251.066.345-.043.094-.109.404-.47.512-.63.109-.161.217-.135.365-.08.148.054.937.442 1.097.521.161.08.268.12.308.188.04.068.04.394-.26 1.42z" />
                </svg>
                <span>Pedir por WhatsApp</span>
              </button>
            </div>

            <button
              type="button"
              className="product-modal-view-cat-link"
              onClick={handleVerEnCatalogo}
            >
              Ver este producto en el catálogo general →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
