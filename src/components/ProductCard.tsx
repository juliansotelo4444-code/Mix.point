import { useState } from 'react';
import type { Product, Precios } from '../types';
import { calcularPrecioUnitario } from '../utils/precios';
import { WHATSAPP_NUMERO } from '../config/constants';

interface Props {
  product: Product;
  addToCart: (product: Product, peso: keyof Precios, cantidad: number) => void;
}

export const ProductCard = ({ product, addToCart }: Props) => {
  const esPorUnidad = product.tipoVenta === 'unidad';

  // Obtenemos solo las escalas que tienen precio válido (> 0)
  const escalasDisponibles = (Object.keys(product.precios) as Array<keyof Precios>).filter(
    (k) => (product.precios[k] ?? 0) > 0
  );

  // Seleccionamos por defecto la primera escala válida disponible
  const escalaInicial: keyof Precios = esPorUnidad
    ? 'unidad'
    : ((product.precios.kg ?? 0) > 0 ? 'kg' : escalasDisponibles[0] || 'kg');

  const [pesoSeleccionado, setPesoSeleccionado] = useState<keyof Precios>(escalaInicial);
  const [prevId, setPrevId] = useState(product.id);
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);

  // Mantener sincronizada la escala si el producto cambia
  if (product.id !== prevId) {
    setPrevId(product.id);
    setPesoSeleccionado(escalaInicial);
  }

  const incrementar = () => setCantidad(prev => prev + 1);
  const decrementar = () => setCantidad(prev => (prev > 1 ? prev - 1 : 1));

  const precioUnitario = calcularPrecioUnitario(product.precios, pesoSeleccionado);
  const tienePrecioValido = precioUnitario > 0;

  // Verificamos si tiene opciones mayoristas cargadas en la planilla
  const tieneMayorista = (product.precios.cincoKg ?? 0) > 0 ||
    (product.precios.diezKg ?? 0) > 0 ||
    (product.precios.veinticincoKg ?? 0) > 0 ||
    (product.precios.treintaKg ?? 0) > 0;

  // Calculamos ahorro si seleccionó un formato mayorista respecto al precio base
  let ahorroPorcentaje = 0;
  if (!esPorUnidad && pesoSeleccionado !== 'kg') {
    const pKg = product.precios.kg ?? 0;
    const pActual = product.precios[pesoSeleccionado] ?? 0;
    if (pKg > 0 && pActual > 0 && pActual < pKg) {
      ahorroPorcentaje = Math.round(((pKg - pActual) / pKg) * 100);
    }
  } else if (esPorUnidad && pesoSeleccionado !== 'unidad') {
    const pUnidad = product.precios.unidad ?? 0;
    const pPack = product.precios[pesoSeleccionado] ?? 0;
    if (pUnidad > 0 && pPack > 0 && pPack < pUnidad) {
      ahorroPorcentaje = Math.round(((pUnidad - pPack) / pUnidad) * 100);
    }
  }

  // Texto explicativo del formato seleccionado
  const getDetalleFormato = () => {
    if (!tienePrecioValido) return null;
    if (esPorUnidad) {
      if (pesoSeleccionado === 'cincoKg') return `Pack x5 unidades • $${(product.precios.cincoKg ?? 0).toLocaleString('es-AR')} c/u`;
      if (pesoSeleccionado === 'diezKg') return `Pack x10 unidades • $${(product.precios.diezKg ?? 0).toLocaleString('es-AR')} c/u`;
      return 'Precio por unidad';
    }
    if (pesoSeleccionado === 'cincoKg') return `Bolsa cerrada 5kg • $${(product.precios.cincoKg ?? 0).toLocaleString('es-AR')}/kg`;
    if (pesoSeleccionado === 'diezKg') return `Bolsa cerrada 10kg • $${(product.precios.diezKg ?? 0).toLocaleString('es-AR')}/kg`;
    if (pesoSeleccionado === 'veinticincoKg') return `Bulto 25kg • $${(product.precios.veinticincoKg ?? 0).toLocaleString('es-AR')}/kg`;
    if (pesoSeleccionado === 'treintaKg') return `Bulto 30kg • $${(product.precios.treintaKg ?? 0).toLocaleString('es-AR')}/kg`;
    return 'Precio por Kilogramo';
  };

  const handleAddToCart = () => {
    addToCart(product, pesoSeleccionado, cantidad);
    setCantidad(1);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1400);
  };

  const handleConsultarWhatsApp = () => {
    const texto = `Hola Mix Point! Me interesa consultar por el producto: *${product.nombre}*. ¿Tienen stock o lista actualizada?`;
    window.open(`https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`, '_blank');
  };

  return (
    <article className="product-card">
      <div className="product-card-img-container">
        <img
          src={product.imagen?.trim() || '/assets/Flyer-mix-point.png'}
          alt={product.nombre}
          className="product-img"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = '/assets/Flyer-mix-point.png';
          }}
        />

        {/* Badges superiores */}
        <div className="product-badges-row">
          {product.categoria && (
            <span className="product-category-tag">{product.categoria}</span>
          )}
          {tieneMayorista && (
            <span className="product-wholesale-badge inline-flex items-center gap-1" title="Disponible para compra mayorista con descuento">
              <svg className="w-3 h-3 fill-current shrink-0" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.955a1 1 0 00.95.69h4.158c.969 0 1.371 1.24.588 1.81l-3.364 2.444a1 1 0 00-.364 1.118l1.286 3.955c.3.921-.755 1.688-1.538 1.118l-3.364-2.444a1 1 0 00-1.175 0l-3.364 2.444c-.783.57-1.838-.197-1.538-1.118l1.286-3.955a1 1 0 00-.364-1.118L2.067 9.382c-.783-.57-.38-1.81.588-1.81h4.158a1 1 0 00.95-.69l1.286-3.955Z" />
              </svg>
              <span>Mayorista</span>
            </span>
          )}
        </div>

        {/* Tag de ahorro en bulto mayorista */}
        {ahorroPorcentaje > 0 && (
          <span className="product-savings-badge inline-flex items-center gap-1">
            <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z" />
              <path d="M7 7h.01" />
            </svg>
            <span>-{ahorroPorcentaje}% por bulto</span>
          </span>
        )}
      </div>

      <div className="product-info">
        <h3 title={product.nombre}>{product.nombre}</h3>
        {product.descripcion ? (
          <p className="description">{product.descripcion}</p>
        ) : (
          <p className="description description--empty">Directo de productores agropecuarios seleccionados.</p>
        )}

        {/* Selector de escala de compra */}
        <div className="selector-container">
          <label htmlFor={`peso-${product.id}`} className="selector-label">
            {esPorUnidad ? 'Presentación' : 'Formato de Venta'}
          </label>

          {esPorUnidad ? (
            escalasDisponibles.length > 1 ? (
              <div className="select-wrapper">
                <select
                  id={`peso-${product.id}`}
                  className="select-formato"
                  value={pesoSeleccionado}
                  onChange={(e) => setPesoSeleccionado(e.target.value as keyof Precios)}
                >
                  <option value="unidad">Por Unidad Individual</option>
                  {(product.precios.cincoKg ?? 0) > 0 && (
                    <option value="cincoKg">Pack Mayorista x5 unidades</option>
                  )}
                  {(product.precios.diezKg ?? 0) > 0 && (
                    <option value="diezKg">Pack Mayorista x10 unidades</option>
                  )}
                </select>
                <span className="select-arrow" aria-hidden="true">▾</span>
              </div>
            ) : (
              <div className="format-static-badge inline-flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                  <path d="m3.3 7 8.7 5 8.7-5" />
                  <path d="M12 22V12" />
                </svg>
                <span>Envasado Individual</span>
              </div>
            )
          ) : (
            escalasDisponibles.length > 0 ? (
              <div className="select-wrapper">
                <select
                  id={`peso-${product.id}`}
                  className="select-formato"
                  value={pesoSeleccionado}
                  onChange={(e) => setPesoSeleccionado(e.target.value as keyof Precios)}
                >
                  {(product.precios.kg ?? 0) > 0 && <option value="kg">Por 1 Kilogramo</option>}
                  {(product.precios.cincoKg ?? 0) > 0 && (
                    <option value="cincoKg">Bolsa 5kg (Mayorista)</option>
                  )}
                  {(product.precios.diezKg ?? 0) > 0 && (
                    <option value="diezKg">Bolsa 10kg (Mayorista)</option>
                  )}
                  {(product.precios.veinticincoKg ?? 0) > 0 && (
                    <option value="veinticincoKg">Bolsa 25kg (Bulto)</option>
                  )}
                  {(product.precios.treintaKg ?? 0) > 0 && (
                    <option value="treintaKg">Bolsa 30kg (Bulto)</option>
                  )}
                </select>
                <span className="select-arrow" aria-hidden="true">▾</span>
              </div>
            ) : (
              <div className="format-static-badge">
                <span>Consultar formatos disponibles</span>
              </div>
            )
          )}
        </div>

        {/* Bloque de Precio */}
        <div className="price-block">
          <div className="price-row">
            <span className="price-label">Precio:</span>
            {tienePrecioValido ? (
              <span className="price-value">
                <strong>${precioUnitario.toLocaleString("es-AR")}</strong>
              </span>
            ) : (
              <span className="price-consultar">A cotizar</span>
            )}
          </div>
          {tienePrecioValido && (
            <span className="price-subdetail">
              {getDetalleFormato()}
            </span>
          )}
        </div>

        {/* Acciones de Compra */}
        {tienePrecioValido ? (
          <div className="card-actions-wrapper">
            <div className="quantity-controls" aria-label="Cantidad a comprar">
              <button
                type="button"
                onClick={decrementar}
                className="qty-btn"
                disabled={cantidad <= 1}
                aria-label="Restar una unidad"
              >
                -
              </button>
              <span className="qty-number" aria-live="polite">{cantidad}</span>
              <button
                type="button"
                onClick={incrementar}
                className="qty-btn"
                aria-label="Sumar una unidad"
              >
                +
              </button>
            </div>

            <div className="product-actions-group">
              <button
                type="button"
                className={`btn-add ${agregado ? 'btn-add--added' : ''}`}
                onClick={handleAddToCart}
                disabled={agregado}
                aria-label={`Agregar ${cantidad} ${product.nombre} al carrito`}
              >
                {agregado ? (
                  <>
                    <span className="btn-add-check" aria-hidden="true">✓</span>
                    <span>¡Agregado!</span>
                  </>
                ) : (
                  <>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
                className="btn-quick-wa"
                onClick={handleConsultarWhatsApp}
                title="Consultar por WhatsApp a un asesor"
                aria-label={`Consultar por ${product.nombre} en WhatsApp`}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="btn-consultar-wa-card inline-flex items-center justify-center gap-2"
            onClick={handleConsultarWhatsApp}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current shrink-0" aria-hidden="true">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.699c.97.53 1.767.818 2.796.818 3.182 0 5.768-2.587 5.769-5.766.001-3.182-2.585-5.804-5.77-5.804zm8.468 5.766c0 4.673-3.799 8.469-8.468 8.469-.99 0-1.953-.18-2.85-.512l-5.181 1.359 1.385-5.059c-.43-.96-.665-2.02-.665-3.12 0-4.673 3.799-8.47 8.468-8.47 4.67 0 8.469 3.797 8.469 8.47z" />
              <path d="M17.507 14.307l-.009.075c-.301 1.026-1.157 1.64-1.908 1.716-.751.077-1.46-.226-2.394-.601-1.341-.539-2.518-1.522-3.32-2.734-.803-1.213-.882-2.183-.585-2.614.298-.432.744-.576 1.06-.576.315 0 .524.015.65.04.148.03.242.067.337.293.118.283.473 1.155.513 1.238.04.083.067.18.014.286-.053.105-.08.172-.158.263-.079.09-.165.2-.236.269-.079.076-.162.158-.07.316.092.158.408.673.875 1.088.601.534 1.107.7 1.265.778.158.079.251.066.345-.043.094-.109.404-.47.512-.63.109-.161.217-.135.365-.08.148.054.937.442 1.097.521.161.08.268.12.308.188.04.068.04.394-.26 1.42z" />
            </svg>
            <span>Consultar por WhatsApp</span>
          </button>
        )}
      </div>
    </article>
  );
};
