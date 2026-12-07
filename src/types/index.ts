// src/types/index.ts

export interface Precios {
  kg: number;
  cincoKg?: number;
  diezKg?: number;
  veinticincoKg?: number;
  treintaKg?: number;
  unidad?: number;
}

export interface Category {
  id: number;
  nombre: string;
  slug: string;
  imagen_portada: string | null;
  orden: number;
  total_productos: number;
}

export interface Product {
  id: number;
  codigo?: string;
  nombre: string;
  categoria: string;
  categoriaSlug?: string;
  descripcion?: string;
  precios: Precios;
  imagen: string;
  tipoVenta: 'peso' | 'unidad';
  stock?: number;
  destacado_carrusel?: boolean;
  badge_carrusel?: string;
  orden_carrusel?: number;
  precio_oferta?: number;
  total_pedidos?: number;
  total_cantidad_pedida?: number;
}

export interface CartItem extends Product {
  quantity: number;
  escalaSeleccionada: keyof Precios;
}