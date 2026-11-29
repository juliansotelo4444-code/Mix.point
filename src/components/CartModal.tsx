import { useState } from 'react';
import { useCartContext } from '../context/CartContext';
import { CheckoutModal } from './CheckoutModal';
import { calcularPrecioUnitario, getEscalaLabel } from '../utils/precios';
import { getProductImage } from '../utils/productImages';
import { PEDIDO_MINIMO } from '../config/constants';

export function CartModal() {
  const {
    cart,
    cartTotal,
    descuentoCupon,
    totalConDescuento,
    cuponAplicado,
    aplicarCupon,
    quitarCupon,
    updateQuantity,
    removeItem,
    showCart,
    setShowCart,
    showCheckout,
    setShowCheckout,
    enviando,
    handleConfirmarPedido,
  } = useCartContext();

  const [copiado, setCopiado] = useState(false);
  const [cuponInput, setCuponInput] = useState('');
  const [cuponLoading, setCuponLoading] = useState(false);
  const [cuponError, setCuponError] = useState('');

  const handleAplicarCupon = async () => {
    setCuponError('');
    setCuponLoading(true);
    const res = await aplicarCupon(cuponInput);
    setCuponLoading(false);
    if (res.ok) {
      setCuponInput('');
    } else {
      setCuponError(res.error || 'Cupón inválido');
    }
  };

  if (!showCart) return null;

  const porcentajePedido = Math.min(100, Math.round((cartTotal / PEDIDO_MINIMO) * 100));
  const cumplePedidoMinimo = cartTotal >= PEDIDO_MINIMO;
  const faltaParaMinimo = Math.max(0, PEDIDO_MINIMO - cartTotal);

  const handleCompartirOCopiar = async () => {
    if (cart.length === 0) return;

    const lineas = cart.map((item) => {
      const label = getEscalaLabel(item.escalaSeleccionada, item.tipoVenta);
      const precioUnitario = calcularPrecioUnitario(item.precios, item.escalaSeleccionada);
      const subtotal = precioUnitario * item.quantity;
      return `• ${item.nombre} (${label}) x${item.quantity}: $${subtotal.toLocaleString('es-AR')}`;
    });

    const textoCompartir =
      `🛒 Mi Lista de Compra en Mix Point:\n\n` +
      `${lineas.join('\n')}\n\n` +
      `💰 Total estimado: $${cartTotal.toLocaleString('es-AR')}\n` +
      `🌐 Catálogo online: https://mix-point.vercel.app/catalogo`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Mi Lista de Compra | Mix Point',
          text: textoCompartir,
        });
        return;
      } catch {
        // Ignorar si el usuario canceló el share nativo
      }
    }

    try {
      await navigator.clipboard.writeText(textoCompartir);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // Ignorar fallo de portapapeles
    }
  };

  return (
    <>
      <div className="cart-modal-overlay" onClick={() => setShowCart(false)}>
        <div className="cart-modal" onClick={(e) => e.stopPropagation()}>
          <div className="cart-modal-header">
            <h2 className="cart-modal-title">Tu Carrito</h2>
            <button className="cart-modal-close" onClick={() => setShowCart(false)} aria-label="Cerrar carrito">✕</button>
          </div>

          {/* BARRA DE PROGRESO DE PEDIDO MÍNIMO */}
          <div className="cart-shipping-progress-container">
            <div className="cart-shipping-progress-header">
              {cumplePedidoMinimo ? (
                <span className="cart-shipping-free-msg">
                  ✓ ¡Alcanzaste el pedido mínimo de ${PEDIDO_MINIMO.toLocaleString('es-AR')}! 📦
                </span>
              ) : (
                <span className="cart-shipping-needed-msg">
                  Te faltan <strong>${faltaParaMinimo.toLocaleString('es-AR')}</strong> para el <strong>Pedido Mínimo (${PEDIDO_MINIMO.toLocaleString('es-AR')})</strong>
                </span>
              )}
              <span className="cart-shipping-pct">{porcentajePedido}%</span>
            </div>
            <div className="cart-shipping-progress-bar">
              <div
                className={`cart-shipping-progress-fill ${cumplePedidoMinimo ? 'cart-shipping-progress-fill--complete' : ''}`}
                style={{ width: `${porcentajePedido}%` }}
              />
            </div>
          </div>

          {cart.length === 0 ? (
            <p className="cart-modal-empty">Todavía no agregaste productos.</p>
          ) : (
            <div className="cart-modal-items">
              {cart.map((item) => {
                const label = getEscalaLabel(item.escalaSeleccionada, item.tipoVenta);
                const precioUnitario = calcularPrecioUnitario(item.precios, item.escalaSeleccionada);
                const subtotal = precioUnitario * item.quantity;

                return (
                  <div key={`${item.id}-${item.escalaSeleccionada}`} className="cart-modal-item">
                    <img
                      src={getProductImage(item.id, item.imagen)}
                      alt={item.nombre}
                      className="cart-modal-item-thumb"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/assets/Flyer-mix-point.png';
                      }}
                    />
                    <div className="cart-modal-item-info">
                      <span className="cart-modal-item-name">{item.nombre}</span>
                      <div className="cart-modal-item-details">
                        <span className="cart-modal-item-meta">{label}</span>
                        <span className="cart-modal-item-cost">${subtotal.toLocaleString('es-AR')}</span>
                        {item.quantity > 1 && (
                          <span className="cart-modal-item-unit">(${precioUnitario.toLocaleString('es-AR')} c/u)</span>
                        )}
                      </div>
                    </div>

                    <div className="cart-item-actions">
                      <div className="cart-item-qty-selector">
                        <button
                          type="button"
                          className="cart-qty-btn"
                          onClick={() => updateQuantity(item.id, item.escalaSeleccionada, item.quantity - 1)}
                          aria-label="Restar una unidad"
                        >
                          -
                        </button>
                        <span className="cart-qty-val">{item.quantity}</span>
                        <button
                          type="button"
                          className="cart-qty-btn"
                          onClick={() => updateQuantity(item.id, item.escalaSeleccionada, item.quantity + 1)}
                          aria-label="Sumar una unidad"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        className="btn-trash-item"
                        onClick={() => removeItem(item.id, item.escalaSeleccionada)}
                        aria-label={`Eliminar ${item.nombre} del carrito`}
                        title="Eliminar producto"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          <line x1="10" y1="11" x2="10" y2="17" />
                          <line x1="14" y1="11" x2="14" y2="17" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="cart-modal-summary">
            {/* CAJA DE CUPÓN */}
            {cart.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                {cuponAplicado ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    color: '#065F46',
                    borderRadius: 8,
                    padding: '8px 10px',
                    fontSize: '0.85rem'
                  }}>
                    <span>
                      🎟️ Cupón <strong>{cuponAplicado.codigo}</strong> ({cuponAplicado.tipo_descuento === 'monto_fijo' ? `$${cuponAplicado.valor_descuento.toLocaleString('es-AR')} OFF` : `${cuponAplicado.valor_descuento}% OFF`}): <strong>-${descuentoCupon.toLocaleString('es-AR')}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={quitarCupon}
                      style={{ background: 'none', border: 'none', color: '#991B1B', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem' }}
                    >
                      Quitar
                    </button>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="text"
                        value={cuponInput}
                        onChange={(e) => setCuponInput(e.target.value.toUpperCase())}
                        placeholder="¿Tenés cupón? Ej: REPONER-XXXX"
                        style={{
                          flex: 1,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(212, 175, 55, 0.35)',
                          background: 'rgba(255,255,255,0.06)',
                          color: 'inherit',
                          fontSize: '0.85rem'
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleAplicarCupon}
                        disabled={cuponLoading || !cuponInput.trim()}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          border: '1px solid rgba(212, 175, 55, 0.5)',
                          background: 'rgba(212, 175, 55, 0.18)',
                          color: 'inherit',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          cursor: 'pointer'
                        }}
                      >
                        {cuponLoading ? '...' : 'Aplicar'}
                      </button>
                    </div>
                    {cuponError && (
                      <div style={{ color: '#f87171', fontSize: '0.78rem', marginTop: 4 }}>{cuponError}</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {descuentoCupon > 0 && (
              <p style={{ margin: '0 0 4px', fontSize: '0.88rem', opacity: 0.85 }}>
                Subtotal: ${cartTotal.toLocaleString('es-AR')} · Descuento: -${descuentoCupon.toLocaleString('es-AR')}
              </p>
            )}
            <p className="cart-modal-total">Total: <span className="gold-text">${totalConDescuento.toLocaleString('es-AR')}</span></p>

            {cart.length > 0 && !cumplePedidoMinimo && (
              <div className="min-alert">
                ⚠️ El pedido mínimo es de <strong>${PEDIDO_MINIMO.toLocaleString('es-AR')}</strong>. Te faltan <strong>${faltaParaMinimo.toLocaleString('es-AR')}</strong> para poder finalizar tu pedido.
              </div>
            )}

            <button
              className="btn-whatsapp"
              onClick={() => {
                if (!cumplePedidoMinimo) return;
                setShowCheckout(true);
              }}
              disabled={cart.length === 0 || !cumplePedidoMinimo}
              style={!cumplePedidoMinimo && cart.length > 0 ? { opacity: 0.65, cursor: 'not-allowed' } : undefined}
            >
              {cart.length > 0 && !cumplePedidoMinimo
                ? `Pedido Mínimo $${PEDIDO_MINIMO.toLocaleString('es-AR')}`
                : 'Finalizar Pedido 📱'}
            </button>

            <button
              type="button"
              className={`btn-share-cart ${copiado ? 'btn-share-cart--copied' : ''}`}
              onClick={handleCompartirOCopiar}
              disabled={cart.length === 0}
            >
              {copiado ? (
                <>✓ ¡Lista copiada al portapapeles!</>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                  Compartir o Copiar Lista
                </>
              )}
            </button>

            <div className="cart-modal-trust">
              <p>COMPRA 100% SEGURA Y CONFIABLE</p>
              <span>🔒 Pagos protegidos | 💳 Transferencias, Tarjetas y Mercado Pago</span>
            </div>
          </div>
        </div>
      </div>

      {showCheckout && (
        <CheckoutModal
          onConfirm={handleConfirmarPedido}
          onClose={() => setShowCheckout(false)}
          enviando={enviando}
        />
      )}
    </>
  );
}