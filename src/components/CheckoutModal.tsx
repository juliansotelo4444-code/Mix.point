import { useState, useEffect } from 'react';
import { useCartContext } from '../context/CartContext';
import { calcularPrecioUnitario, getEscalaLabel } from '../utils/precios';
import { PEDIDO_MINIMO } from '../config/constants';
import {
  type DatosEntrega,
  DATOS_VACIOS,
  cargarDatosGuardados,
  guardarDatosEntrega,
  borrarDatosEntrega,
} from '../utils/datosEntrega';

interface Props {
  onConfirm: (datos: DatosEntrega) => void;
  onClose: () => void;
  enviando: boolean;
}

export function CheckoutModal({ onConfirm, onClose, enviando }: Props) {
  const { cart, cartTotal, descuentoCupon, totalConDescuento, cuponAplicado, sincronizarCarritoConDatos } = useCartContext();
  const [datos, setDatos] = useState<DatosEntrega>(cargarDatosGuardados);
  const [errores, setErrores] = useState<Partial<DatosEntrega>>({});
  const [recordar, setRecordar] = useState(true);

  // Captura temprana del carrito en BD apenas el cliente escribe un teléfono/email válido
  useEffect(() => {
    const telDigits = String(datos.telefono || '').replace(/\D/g, '');
    const emailStr = String(datos.email || '').trim();
    if (cart.length === 0 || (telDigits.length < 8 && !emailStr.includes('@'))) return;

    const timer = setTimeout(() => {
      sincronizarCarritoConDatos(datos);
    }, 1500);

    return () => clearTimeout(timer);
  }, [datos.nombre, datos.telefono, datos.email, datos.direccion, datos.zona, cart.length, sincronizarCarritoConDatos]);

  const validar = (): boolean => {
    const nuevosErrores: Partial<DatosEntrega> = {};
    if (!datos.nombre.trim()) nuevosErrores.nombre = 'Ingresá tu nombre y apellido';
    if (!datos.telefono.trim() || datos.telefono.replace(/\D/g, '').length < 8) {
      nuevosErrores.telefono = 'Ingresá un teléfono válido';
    }
    if (!datos.direccion.trim()) nuevosErrores.direccion = 'Ingresá tu dirección completa';
    if (!datos.zona.trim()) nuevosErrores.zona = 'Ingresá tu zona o barrio';

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validar()) return;
    if (cartTotal < PEDIDO_MINIMO) {
      alert(`El pedido mínimo es de $${PEDIDO_MINIMO.toLocaleString('es-AR')}.`);
      return;
    }

    if (recordar) {
      guardarDatosEntrega(datos);
    } else {
      borrarDatosEntrega();
    }

    onConfirm(datos);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setDatos(prev => ({ ...prev, [name]: value }));
    if (errores[name as keyof DatosEntrega]) {
      setErrores(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleBorrarDatosGuardados = () => {
    borrarDatosEntrega();
    setDatos(DATOS_VACIOS);
    setErrores({});
  };

  const hayDatosGuardados = datos.nombre || datos.telefono || datos.direccion || datos.zona;

  return (
    <div className="checkout-modal-overlay" onClick={onClose}>
      <div className="checkout-modal" onClick={(e) => e.stopPropagation()}>
        <button className="checkout-modal-close" onClick={onClose} aria-label="Cerrar">✕</button>
        <h2 className="checkout-modal-title">Datos de entrega</h2>
        <p className="checkout-modal-subtitle">
          Necesitamos estos datos para confirmar tu pedido y coordinar la entrega.
        </p>

        {cart.length > 0 && (
          <div className="checkout-order-summary">
            <div className="checkout-summary-header">
              <span className="checkout-summary-title">📦 Detalle de envío</span>
              <span className="checkout-summary-total">
                Total: ${totalConDescuento.toLocaleString('es-AR')}
                {cuponAplicado && descuentoCupon > 0 && (
                  <small style={{ marginLeft: 6, color: '#10b981' }}>
                    (-${descuentoCupon.toLocaleString('es-AR')} · {cuponAplicado.codigo})
                  </small>
                )}
              </span>
            </div>
            <ul className="checkout-summary-list">
              {cart.map((item) => {
                const label = getEscalaLabel(item.escalaSeleccionada, item.tipoVenta);
                const precioUnitario = calcularPrecioUnitario(item.precios, item.escalaSeleccionada);
                const subtotal = precioUnitario * item.quantity;
                return (
                  <li key={`${item.id}-${item.escalaSeleccionada}`} className="checkout-summary-item">
                    <span className="checkout-item-name">
                      {item.nombre} <small className="checkout-item-qty">({label} x{item.quantity})</small>
                    </span>
                    <span className="checkout-item-cost">
                      ${subtotal.toLocaleString('es-AR')}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <form onSubmit={handleSubmit} className="checkout-form">
          <div className="checkout-field">
            <label htmlFor="nombre">Nombre y apellido *</label>
            <input
              id="nombre"
              name="nombre"
              value={datos.nombre}
              onChange={handleChange}
              placeholder="Ej: Juan Pérez"
              className={errores.nombre ? 'input-error' : ''}
            />
            {errores.nombre && <span className="field-error">{errores.nombre}</span>}
          </div>

          <div className="checkout-fields-row">
            <div className="checkout-field">
              <label htmlFor="telefono">Teléfono *</label>
              <input
                id="telefono"
                name="telefono"
                type="tel"
                value={datos.telefono}
                onChange={handleChange}
                placeholder="Ej: 11 1234 5678"
                className={errores.telefono ? 'input-error' : ''}
              />
              {errores.telefono && <span className="field-error">{errores.telefono}</span>}
            </div>

            <div className="checkout-field">
              <label htmlFor="zona">Zona / Barrio *</label>
              <input
                id="zona"
                name="zona"
                value={datos.zona}
                onChange={handleChange}
                placeholder="Ej: Ituzaingó, zona oeste"
                className={errores.zona ? 'input-error' : ''}
              />
              {errores.zona && <span className="field-error">{errores.zona}</span>}
            </div>
          </div>

          <div className="checkout-field">
            <label htmlFor="direccion">Dirección completa *</label>
            <input
              id="direccion"
              name="direccion"
              value={datos.direccion}
              onChange={handleChange}
              placeholder="Calle, número, piso/depto"
              className={errores.direccion ? 'input-error' : ''}
            />
            {errores.direccion && <span className="field-error">{errores.direccion}</span>}
          </div>

          <div className="checkout-field">
            <label htmlFor="horarioEntrega">⏰ ¿A qué hora preferís recibir tu pedido?</label>
            <select
              id="horarioEntrega"
              name="horarioEntrega"
              value={datos.horarioEntrega || 'Mañana (09:00 a 13:00 hs)'}
              onChange={handleChange}
              className="checkout-select"
            >
              <option value="Mañana (09:00 a 13:00 hs)">🌅 Por la mañana (09:00 a 13:00 hs)</option>
              <option value="Tarde (13:00 a 18:00 hs)">🌇 Por la tarde (13:00 a 18:00 hs)</option>
              <option value="Todo el día (09:00 a 18:00 hs)">📦 Todo el día (09:00 a 18:00 hs)</option>
              <option value="Lo antes posible (coordinar por WhatsApp)">⚡ Lo antes posible (coordinar por WhatsApp)</option>
              <option value="Horario especial (detallar en notas abajo)">🕒 Horario especial (detallar en notas abajo)</option>
            </select>
          </div>

          <div className="checkout-fields-row">
            <div className="checkout-field">
              <label htmlFor="metodoPago">Forma de pago</label>
              <select
                id="metodoPago"
                name="metodoPago"
                value={datos.metodoPago || 'Transferencia bancaria'}
                onChange={handleChange}
                className="checkout-select"
              >
                <option value="Transferencia bancaria">🏦 Transferencia bancaria</option>
                <option value="Efectivo contra entrega">💵 Efectivo al recibir</option>
                <option value="Mercado Pago">💳 Mercado Pago</option>
              </select>
            </div>

            <div className="checkout-field">
              <label htmlFor="notas">Aclaraciones (opcional)</label>
              <input
                id="notas"
                name="notas"
                value={datos.notas || ''}
                onChange={handleChange}
                placeholder="Ej: Timbre 2B, entregar después de 14hs"
              />
            </div>
          </div>

          <label className="checkout-remember">
            <input
              type="checkbox"
              checked={recordar}
              onChange={(e) => setRecordar(e.target.checked)}
            />
            Recordar mis datos en este dispositivo para el próximo pedido
          </label>

          {cartTotal < PEDIDO_MINIMO && (
            <div style={{ color: '#b45309', background: '#fef3c7', padding: '10px 14px', borderRadius: 8, fontSize: '0.85rem', marginBottom: 12, textAlign: 'center', fontWeight: 600 }}>
              ⚠️ El pedido mínimo es de ${PEDIDO_MINIMO.toLocaleString('es-AR')}. Agregá más productos para continuar.
            </div>
          )}

          <button type="submit" className="checkout-submit-btn" disabled={enviando || cartTotal < PEDIDO_MINIMO}>
            {enviando ? 'Confirmando pedido...' : 'Confirmar pedido y continuar 📱'}
          </button>

          {hayDatosGuardados && (
            <button
              type="button"
              className="checkout-clear-link"
              onClick={handleBorrarDatosGuardados}
            >
              ¿No sos vos? Borrar datos guardados
            </button>
          )}
        </form>
      </div>
    </div>
  );
}