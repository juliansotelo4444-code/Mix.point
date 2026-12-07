import { useState, useEffect, useRef } from 'react';
import type { CartItem, Precios, Product } from '../types';
import { calcularPrecioUnitario, getEscalaLabel } from '../utils/precios';
import { getProductImage } from '../utils/productImages';

export interface SuggestedProduct extends Product {
  escalaSugerida: keyof Precios;
  motivo: string;
}

interface SuggestionResponseState {
  phone8: string;
  esClienteRecurrente: boolean;
  pedidosPrevios: number;
  sugerencias: SuggestedProduct[];
}

interface Props {
  telefono: string;
  cart: CartItem[];
  addToCart: (product: Product, peso: keyof Precios, cantidad: number) => void;
}

/**
 * Muestra sugerencias de productos de alta rotación y afinidad para clientes
 * recurrentes (con 2 o más pedidos previos) al momento de generar su pedido.
 */
export function RepeatOrderSuggestions({ telefono, cart, addToCart }: Props) {
  const digits = String(telefono || '').replace(/\D/g, '');
  const phone8 = digits.length >= 8 ? digits.slice(-8) : '';

  const [suggestionState, setSuggestionState] = useState<SuggestionResponseState | null>(null);
  const cartIdsRef = useRef<number[]>(cart.map((item) => item.id));

  useEffect(() => {
    cartIdsRef.current = cart.map((item) => item.id);
  }, [cart]);

  useEffect(() => {
    if (!phone8) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/sugerencias', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            telefono: phone8,
            cartProductIds: cartIdsRef.current,
            limit: 4,
          }),
        });
        if (!res.ok) return;

        const data = await res.json();
        if (controller.signal.aborted) return;

        if (data && data.ok) {
          setSuggestionState({
            phone8,
            esClienteRecurrente: Boolean(data.esClienteRecurrente),
            pedidosPrevios: Number(data.pedidosPrevios) || 0,
            sugerencias: Array.isArray(data.sugerencias) ? data.sugerencias : [],
          });
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          // Respaldo silencioso: no interrumpimos la generación del pedido
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [phone8]);

  const activeResult = phone8 && suggestionState?.phone8 === phone8 ? suggestionState : null;

  if (!activeResult || !activeResult.esClienteRecurrente || activeResult.sugerencias.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Productos sugeridos para clientes frecuentes"
      className="rounded-xl border border-[#76A33E]/35 bg-[#f7faf3] p-3.5 mb-3.5 shadow-sm"
    >
      <div className="mb-2.5">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#76A33E]/15 text-[#5c8030] text-[11px] font-bold">
          ✨ Sugeridos para vos · Cliente frecuente
        </span>
        <p className="text-xs text-gray-600 mt-1 leading-snug">
          Productos de alta rotación que combinan con lo que cargaste en este pedido:
        </p>
      </div>

      <div className="space-y-2">
        {activeResult.sugerencias.map((item) => {
          const precioUnitario = calcularPrecioUnitario(item.precios, item.escalaSugerida);
          const escalaLabel = getEscalaLabel(item.escalaSugerida, item.tipoVenta);
          const enCarrito = cart.find(
            (c) => c.id === item.id && c.escalaSeleccionada === item.escalaSugerida
          );

          return (
            <div
              key={`${item.id}-${item.escalaSugerida}`}
              className="flex items-center gap-2.5 bg-white rounded-lg border border-gray-200/80 p-2"
            >
              <img
                src={getProductImage(item.id, item.imagen)}
                alt={item.nombre}
                className="w-11 h-11 rounded-lg object-cover border border-gray-200 bg-white shrink-0"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.onerror = null;
                  target.src = '/assets/Flyer-mix-point.png';
                }}
              />

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-gray-900 leading-tight truncate">
                  {item.nombre}
                </p>
                <p className="text-[11px] text-[#5c8030] font-medium truncate mt-0.5">
                  {item.motivo}
                </p>
                <p className="text-xs font-bold text-[#1b2e24] mt-0.5">
                  ${precioUnitario.toLocaleString('es-AR')}
                  <span className="text-[11px] font-normal text-gray-500"> / {escalaLabel}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => addToCart(item, item.escalaSugerida, 1)}
                className={
                  enCarrito
                    ? 'bg-[#1b2e24] hover:bg-[#0f241b] text-white text-xs font-bold px-2.5 py-1.5 rounded-lg shrink-0 transition-colors cursor-pointer'
                    : 'bg-[#76A33E] hover:bg-[#5c8030] text-white text-xs font-bold px-3 py-1.5 rounded-lg shrink-0 transition-colors cursor-pointer'
                }
              >
                {enCarrito ? `✓ x${enCarrito.quantity} (+1)` : '+ Sumar'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
