import { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useCartContext } from '../context/CartContext';
import type { CartItem } from '../types';
import {
  DATOS_VACIOS,
  cargarDatosGuardados,
  guardarDatosEntrega,
} from '../utils/datosEntrega';

interface ReponerApiResponse {
  ok: boolean;
  error?: string;
  remito?: {
    id: number;
    numero: string;
    fecha: string;
    cliente_nombre: string;
    telefono: string;
    direccion: string;
    zona: string;
  };
  items?: CartItem[];
  cuponValido?: boolean;
  cupon?: {
    id: number;
    codigo: string;
    tipo_descuento: 'porcentaje' | 'monto_fijo';
    valor_descuento: number;
    valido_hasta?: string;
  } | null;
  errorCupon?: string | null;
}

export function Reponer() {
  const { pedidoId } = useParams<{ pedidoId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { replaceCart, setShowCart, setCuponDirecto, setRemitoOrigenId, cuponAplicado } = useCartContext();

  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [detalle, setDetalle] = useState<ReponerApiResponse | null>(null);
  const [mensajeError, setMensajeError] = useState('');
  const loadedKeyRef = useRef<string>('');

  useEffect(() => {
    const cuponParam = (searchParams.get('cupon') || '').trim().toUpperCase();
    const key = `${pedidoId || ''}|${cuponParam}`;
    if (!pedidoId || loadedKeyRef.current === key) return;
    loadedKeyRef.current = key;

    let cancelado = false;

    async function cargarReposicion() {
      setEstado('cargando');
      try {
        const url = `/api/reponer?pedidoId=${encodeURIComponent(pedidoId || '')}${cuponParam ? `&cupon=${encodeURIComponent(cuponParam)}` : ''}`;
        const resp = await fetch(url);
        const data: ReponerApiResponse = await resp.json();
        if (cancelado) return;

        if (!resp.ok || !data.ok) {
          setEstado('error');
          setMensajeError(data.error || 'No se pudo cargar tu pedido anterior.');
          return;
        }

        const loadedItems = Array.isArray(data.items) ? data.items : [];
        if (loadedItems.length > 0) {
          replaceCart(loadedItems);
        }

        if (data.remito?.id) {
          setRemitoOrigenId(data.remito.id);
        }

        if (data.cuponValido && data.cupon) {
          setCuponDirecto(data.cupon);
        }

        if (data.remito) {
          const prev = cargarDatosGuardados();
          if (!prev.telefono && !prev.nombre) {
            guardarDatosEntrega({
              ...DATOS_VACIOS,
              nombre: data.remito.cliente_nombre || '',
              telefono: data.remito.telefono || '',
              direccion: data.remito.direccion || '',
              zona: data.remito.zona || '',
            });
          }
        }

        setDetalle(data);
        setEstado('listo');
        setTimeout(() => {
          if (!cancelado && loadedItems.length > 0) {
            setShowCart(true);
          }
        }, 250);
      } catch {
        if (!cancelado) {
          setEstado('error');
          setMensajeError('Error de conexión al recuperar tu pedido.');
        }
      }
    }

    cargarReposicion();
    return () => {
      cancelado = true;
    };
  }, [pedidoId, searchParams, replaceCart, setCuponDirecto, setRemitoOrigenId, setShowCart]);

  return (
    <section
      style={{
        minHeight: '72vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 16px',
        background: '#FAF8F5',
      }}
    >
      <div
        style={{
          maxWidth: 580,
          width: '100%',
          background: '#ffffff',
          border: '1px solid #E6DFD3',
          borderRadius: 20,
          padding: '36px 28px',
          color: '#1b1816',
          textAlign: 'center',
          boxShadow: '0 14px 36px rgba(22, 51, 39, 0.08)',
        }}
      >
        {estado === 'cargando' && (
          <>
            <div
              className="w-14 h-14 rounded-2xl mx-auto mb-4 bg-gradient-to-br from-[#1B4332] to-[#265A43] text-[#ECF4E2] flex items-center justify-center shadow-[0_6px_16px_rgba(27,67,50,0.18)]"
              aria-hidden="true"
            >
              <svg className="w-6 h-6 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21 12a9 9 0 1 1-6.219-8.56" />
              </svg>
            </div>
            <h1 style={{ fontSize: '1.5rem', margin: '0 0 8px', color: '#163327', fontFamily: 'var(--font-title)' }}>
              Preparando tu reposición...
            </h1>
            <p style={{ color: '#4e4741', margin: 0, fontSize: '0.95rem' }}>
              Estamos cargando los productos de tu último pedido con los precios vigentes.
            </p>
          </>
        )}

        {estado === 'error' && (
          <>
            <div
              className="w-14 h-14 rounded-2xl mx-auto mb-4 bg-gradient-to-br from-[#a8610d] to-[#c88a35] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(168,97,13,0.22)]"
              aria-hidden="true"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <h1 style={{ fontSize: '1.45rem', margin: '0 0 10px', color: '#163327', fontFamily: 'var(--font-title)' }}>
              No pudimos cargar ese enlace
            </h1>
            <p style={{ color: '#4e4741', margin: '0 0 22px', fontSize: '0.95rem' }}>{mensajeError}</p>
            <button
              type="button"
              className="btn-whatsapp"
              onClick={() => navigate('/catalogo')}
            >
              Ir al Catálogo Completo
            </button>
          </>
        )}

        {estado === 'listo' && detalle && (
          <>
            <div
              className="w-14 h-14 rounded-2xl mx-auto mb-4 bg-gradient-to-br from-[#1B4332] to-[#76A33E] text-white flex items-center justify-center shadow-[0_6px_16px_rgba(27,67,50,0.18)]"
              aria-hidden="true"
            >
              <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <path d="m9 11 3 3L22 4" />
              </svg>
            </div>
            <h1 style={{ fontSize: '1.65rem', margin: '0 0 8px', color: '#163327', fontFamily: 'var(--font-title)' }}>
              ¡Hola {detalle.remito?.cliente_nombre || 'cliente'}!
            </h1>
            <p style={{ color: '#4e4741', margin: '0 0 20px', lineHeight: 1.55, fontSize: '0.95rem' }}>
              Cargamos <strong style={{ color: '#163327' }}>{detalle.items?.length || 0} producto(s)</strong> de tu pedido{' '}
              <strong style={{ color: '#163327' }}>#{detalle.remito?.numero}</strong> directamente en tu carrito.
            </p>

            {(detalle.cuponValido || cuponAplicado) && (
              <div
                className="inline-flex items-center justify-center gap-2 w-full"
                style={{
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  color: '#065F46',
                  padding: '12px 14px',
                  borderRadius: 12,
                  marginBottom: 18,
                  fontSize: '0.92rem',
                }}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                  <path d="M13 5v2M13 17v2M13 11v2" />
                </svg>
                <span>
                  Cupón <strong>{(detalle.cupon || cuponAplicado)?.codigo}</strong> aplicado (
                  {(detalle.cupon || cuponAplicado)?.tipo_descuento === 'monto_fijo'
                    ? `$${(detalle.cupon || cuponAplicado)?.valor_descuento.toLocaleString('es-AR')} OFF`
                    : `${(detalle.cupon || cuponAplicado)?.valor_descuento}% OFF`}
                  )
                </span>
              </div>
            )}

            {detalle.errorCupon && (
              <div
                className="inline-flex items-center justify-center gap-2 w-full"
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#991B1B',
                  padding: '10px 14px',
                  borderRadius: 12,
                  marginBottom: 18,
                  fontSize: '0.88rem',
                }}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" x2="12" y1="8" y2="12" />
                  <line x1="12" x2="12.01" y1="16" y2="16" />
                </svg>
                <span>{detalle.errorCupon} Igual tenés todos tus productos listos en el carrito.</span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn-whatsapp inline-flex items-center justify-center gap-2"
                onClick={() => setShowCart(true)}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                <span>Ver mi Carrito y Confirmar Pedido</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/catalogo')}
                style={{
                  background: '#FAF8F5',
                  border: '1px solid #1B4332',
                  color: '#1B4332',
                  borderRadius: 12,
                  padding: '11px 16px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontSize: '0.92rem',
                }}
              >
                Agregar o cambiar productos en el Catálogo
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
