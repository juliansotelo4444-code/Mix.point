import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Category } from '../types';

export interface CategoryCardProps {
  category: Category;
  to: string;
  onSelect?: (category: Category) => void;
  priority?: boolean;
}

/**
 * Tarjeta editorial full-bleed de categoría para la portada del catálogo.
 */
export function CategoryCard({
  category,
  to,
  onSelect,
  priority = false,
}: CategoryCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const portadaSrc = category.imagen_portada?.trim() || null;
  const mostrarImagen = Boolean(portadaSrc && failedSrc !== portadaSrc);

  return (
    <Link
      to={to}
      onClick={() => onSelect?.(category)}
      aria-label={`${category.nombre} (${category.total_productos} productos)`}
      className="category-card group relative block w-full h-44 sm:h-52 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-[box-shadow,transform] duration-300 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#1B4332]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF8F5] motion-reduce:transition-none motion-reduce:active:scale-100"
    >
      {mostrarImagen && portadaSrc ? (
        <img
          src={portadaSrc}
          alt={category.nombre}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailedSrc(portadaSrc)}
          className="category-card-img absolute inset-0 w-full h-full object-cover will-change-transform group-hover:scale-105 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : (
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#1B4332] to-[#2D6A4F]"
          aria-hidden="true"
        />
      )}

      <div
        className="absolute inset-0 bg-black/35 group-hover:bg-black/25 transition-colors duration-300 motion-reduce:transition-none"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full h-full flex items-center justify-center text-center px-5">
        <h2 className="text-white text-2xl md:text-3xl font-bold tracking-tight leading-snug drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]">
          {category.nombre}
        </h2>
      </div>
    </Link>
  );
}
