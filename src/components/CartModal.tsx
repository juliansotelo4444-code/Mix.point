import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCartContext } from '../context/CartContext';
import { CheckoutModal } from './CheckoutModal';
import { calcularPrecioUnitario, getEscalaLabel } from '../utils/precios';
import { getProductImage } from '../utils/productImages';

export function CartModal() {
  const navigate = useNavigate();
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

  const handleIrAlCatalogo = () => {
    setShowCart(false);
    navigate('/catalogo');
  };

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

          {cart.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 text-center">
              <div
                aria-hidden="true"
                className="w-16 h-16 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] text-[#1B4332] flex items-center justify-center mb-4 shadow-sm"
              >
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
              </div>
              <p className="text-base font-bold text-[#163327] m-0 mb-1">
                Tu carrito está vacío
              </p>
              <p className="text-sm text-[#5E5850] m-0 mb-6 max-w-xs">
                Explorá el catálogo mayorista y agregá tus frutos secos, mixes o harinas favoritos.
              </p>
              <button
                type="button"
                onClick={handleIrAlCatalogo}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#76A33E] text-white text-sm font-bold transition-colors shadow-sm"
              >
                <span>Explorar catálogo</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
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
                    borderRadius: 10,
                    padding: '9px 12px',
                    fontSize: '0.84rem',
                    gap: 8,
                  }}>
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                        <path d="M13 5v2M13 17v2M13 11v2" />
                      </svg>
                      <span className="truncate">
                        Cupón <strong>{cuponAplicado.codigo}</strong> ({cuponAplicado.tipo_descuento === 'monto_fijo' ? `$${cuponAplicado.valor_descuento.toLocaleString('es-AR')} OFF` : `${cuponAplicado.valor_descuento}% OFF`}): <strong>-${descuentoCupon.toLocaleString('es-AR')}</strong>
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={quitarCupon}
                      style={{ background: 'none', border: 'none', color: '#991B1B', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem', flexShrink: 0 }}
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
                          padding: '9px 12px',
                          borderRadius: 10,
                          border: '1px solid #D9CFC0',
                          background: '#FAF8F5',
                          color: '#1b1816',
                          fontSize: '0.85rem',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleAplicarCupon}
                        disabled={cuponLoading || !cuponInput.trim()}
                        style={{
                          padding: '9px 14px',
                          borderRadius: 10,
                          border: '1px solid #1B4332',
                          background: '#1B4332',
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          cursor: cuponLoading || !cuponInput.trim() ? 'not-allowed' : 'pointer',
                          opacity: cuponLoading || !cuponInput.trim() ? 0.55 : 1,
                          transition: 'opacity 0.2s, background 0.2s',
                        }}
                      >
                        {cuponLoading ? '...' : 'Aplicar'}
                      </button>
                    </div>
                    {cuponError && (
                      <div style={{ color: '#b91c1c', fontSize: '0.78rem', marginTop: 4 }}>{cuponError}</div>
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

            <button
              className="btn-whatsapp inline-flex items-center justify-center gap-2"
              onClick={() => setShowCheckout(true)}
              disabled={cart.length === 0}
            >
              <span>Finalizar Pedido</span>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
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
              <span className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#1B4332] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Pagos protegidos
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 text-[#1B4332] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="14" x="2" y="5" rx="2" />
                    <line x1="2" x2="22" y1="10" y2="10" />
                  </svg>
                  Transferencias, Tarjetas y Mercado Pago
                </span>
              </span>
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
