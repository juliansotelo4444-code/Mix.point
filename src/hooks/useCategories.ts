import { useState, useEffect, useMemo } from 'react';
import type { Category, Product } from '../types';
import { slugify } from '../utils/slug';

const CATEGORIES_CACHE_KEY = 'mixpoint_categories_neon_v2';

const DEFAULT_CATEGORY_COVERS: Record<string, string> = {
  'frutos-secos': '/assets/categorias/frutos-secos.jpg',
  'frutas-desecadas': '/assets/categorias/frutos-secos.jpg',
  mixes: '/assets/categorias/mixes.jpg',
  'mix-snacks': '/assets/categorias/mixes.jpg',
  snacks: '/assets/categorias/snacks.jpg',
  legumbres: '/assets/categorias/legumbres.jpg',
  semillas: '/assets/categorias/semillas.jpg',
  cereales: '/assets/categorias/cereales.jpg',
  harinas: '/assets/categorias/harinas.jpg',
  condimentos: '/assets/categorias/condimentos.jpg',
  reposteria: '/assets/categorias/reposteria.jpg',
  'reposteria-sin-tilde': '/assets/categorias/reposteria-sin-tilde.jpg',
  'chocolates-sin-tacc': '/assets/categorias/chocolates-sin-tacc.jpg',
  azucares: '/assets/categorias/azucares.jpg',
  'azucares-sin-tilde': '/assets/categorias/azucares.jpg',
  aceites: '/assets/categorias/aceites.jpg',
  herboristeria: '/assets/categorias/herboristeria.jpg',
  suplementos: '/assets/categorias/suplementos.jpg',
  otros: '/assets/categorias/otros.jpg',
  varios: '/assets/categorias/varios.jpg',
};

function getCachedCategories(): Category[] {
  try {
    const raw = localStorage.getItem(CATEGORIES_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Modo privado o localStorage bloqueado
  }
  return [];
}

function buildCategoriesFromProducts(products: Product[]): Category[] {
  const bySlug = new Map<string, Category>();

  for (const p of products) {
    const nombre = (p.categoria || 'Varios').trim();
    const slug = (p.categoriaSlug && p.categoriaSlug.trim()) || slugify(nombre);
    if (!slug) continue;

    const existing = bySlug.get(slug);
    if (existing) {
      existing.total_productos += 1;
    } else {
      bySlug.set(slug, {
        id: 0,
        nombre,
        slug,
        imagen_portada: DEFAULT_CATEGORY_COVERS[slug] || null,
        orden: 0,
        total_productos: 1,
      });
    }
  }

  return Array.from(bySlug.values()).sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es')
  );
}

/**
 * Obtiene las categorías reales desde /api/categorias (Neon DB), con caché local
 * y respaldo derivado de productos cargados si la API no está disponible.
 */
export function useCategories(fallbackProducts: Product[] = []) {
  const [apiCategories, setApiCategories] = useState<Category[]>(getCachedCategories);
  const [loading, setLoading] = useState<boolean>(() => getCachedCategories().length === 0);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancel = false;

    async function cargarCategorias() {
      try {
        const res = await fetch(`/api/categorias?_t=${Date.now()}`);
        if (!res.ok) {
          throw new Error(`Error HTTP ${res.status} al cargar categorías`);
        }

        const data = await res.json();
        if (!Array.isArray(data)) {
          throw new Error('Formato inesperado de categorías');
        }
        if (cancel) return;

        const normalizadas: Category[] = data.map((c: Record<string, unknown>) => {
          const nombre = String(c.nombre || 'Varios').trim();
          const slug = String(c.slug || '').trim() || slugify(nombre);
          const rawPortada = typeof c.imagen_portada === 'string' ? c.imagen_portada.trim() : '';

          return {
            id: Number(c.id) || 0,
            nombre,
            slug,
            imagen_portada: rawPortada || DEFAULT_CATEGORY_COVERS[slug] || null,
            orden: Number(c.orden) || 0,
            total_productos: Number(c.total_productos) || 0,
          };
        });

        setApiCategories(normalizadas);
        try {
          localStorage.setItem(CATEGORIES_CACHE_KEY, JSON.stringify(normalizadas));
        } catch {
          // Ignorar error de cuota/almacenamiento
        }
        setError(null);
        setLoading(false);
      } catch (err: unknown) {
        if (cancel) return;
        const msg = err instanceof Error ? err.message : 'No se pudieron cargar las categorías';
        setError(msg);
        setLoading(false);
      }
    }

    cargarCategorias();

    return () => {
      cancel = true;
    };
  }, [reloadTick]);

  const categories = useMemo(() => {
    if (apiCategories.length > 0) return apiCategories;
    if (fallbackProducts.length > 0) return buildCategoriesFromProducts(fallbackProducts);
    return [];
  }, [apiCategories, fallbackProducts]);

  const refetch = () => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  return {
    categories,
    loading: loading && categories.length === 0,
    error: categories.length === 0 ? error : null,
    refetch,
  };
}
