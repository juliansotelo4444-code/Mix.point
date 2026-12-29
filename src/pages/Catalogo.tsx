import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { useCategories } from '../hooks/useCategories';
import { useCartContext } from '../context/CartContext';
import { CategoryCard } from '../components/CategoryCard';
import { ProductCard } from '../components/ProductCard';
import { PageCTA } from '../components/PageCTA';
import { slugify, coincideBusqueda } from '../utils/slug';
import type { Product } from '../types';

const PRODUCTOS_POR_PAGINA = 24;

type TipoOrden = 'relevancia' | 'precio-menor' | 'precio-mayor' | 'nombre-az';

const getPrecioBase = (p: Product): number => {
  if (p.tipoVenta === 'unidad') {
    return p.precios.unidad ?? p.precios.kg ?? 0;
  }
  if ((p.precios.kg ?? 0) > 0) {
    return p.precios.kg;
  }
  const primerPrecioValido = (Object.values(p.precios) as Array<number | undefined>).find(
    (v) => (v ?? 0) > 0
  );
  return primerPrecioValido ?? 0;
};

const scrollTopRespectingMotion = () => {
  if (typeof window === 'undefined') return;
  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
};

export function Catalogo() {
  const { products, loading: productsLoading, error: productsError } = useProducts();
  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategories(products);
  const { addToCart } = useCartContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const categoriaParam = searchParams.get('categoria')?.trim() || '';
  const buscarParam = searchParams.get('buscar')?.trim() || '';
  const categoriaSlugActiva = categoriaParam ? slugify(categoriaParam) : '';
  const enVistaProductos = Boolean(categoriaSlugActiva || buscarParam);

  const [query, setQuery] = useState(buscarParam);
  const [prevBuscarParam, setPrevBuscarParam] = useState(buscarParam);
  const [prevCategoriaSlug, setPrevCategoriaSlug] = useState(categoriaSlugActiva);
  const [filtroTipoVenta, setFiltroTipoVenta] = useState<'todos' | 'peso' | 'unidad'>('todos');
  const [orden, setOrden] = useState<TipoOrden>('relevancia');
  const [limiteVisible, setLimiteVisible] = useState(PRODUCTOS_POR_PAGINA);

  if (buscarParam !== prevBuscarParam) {
    setPrevBuscarParam(buscarParam);
    if (buscarParam !== query.trim()) {
      setQuery(buscarParam);
    }
    setLimiteVisible(PRODUCTOS_POR_PAGINA);
  }

  if (categoriaSlugActiva !== prevCategoriaSlug) {
    setPrevCategoriaSlug(categoriaSlugActiva);
    setLimiteVisible(PRODUCTOS_POR_PAGINA);
  }

  const categoriaActivaObj = useMemo(() => {
    if (!categoriaSlugActiva || categoriaSlugActiva === 'todos') return null;
    return categories.find((c) => slugify(c.slug || c.nombre) === categoriaSlugActiva) ?? null;
  }, [categories, categoriaSlugActiva]);

  const tituloVistaProductos = useMemo(() => {
    const busquedaActiva = query.trim() || buscarParam;
    if (categoriaActivaObj) return categoriaActivaObj.nombre;
    if (categoriaSlugActiva && categoriaSlugActiva !== 'todos') return categoriaParam;
    if (busquedaActiva) return `Resultados para "${busquedaActiva}"`;
    if (categoriaSlugActiva === 'todos') return 'Todos los productos';
    return 'Catálogo de productos';
  }, [categoriaSlugActiva, categoriaActivaObj, categoriaParam, buscarParam, query]);

  useEffect(() => {
    if (!enVistaProductos) {
      document.title = 'Categorías | Catálogo Mix Point';
    } else {
      document.title = `${tituloVistaProductos} | Catálogo Mix Point`;
    }
  }, [enVistaProductos, tituloVistaProductos]);

  const productosFiltrados = useMemo(() => {
    return products.filter((p) => {
      const prodSlug = slugify(p.categoriaSlug || p.categoria || 'Varios');
      const matchCategoria =
        !categoriaSlugActiva ||
        categoriaSlugActiva === 'todos' ||
        prodSlug === categoriaSlugActiva;

      const matchTipo =
        filtroTipoVenta === 'todos' ||
        (filtroTipoVenta === 'peso' && p.tipoVenta === 'peso') ||
        (filtroTipoVenta === 'unidad' && p.tipoVenta === 'unidad');

      if (!matchCategoria || !matchTipo) return false;
      return coincideBusqueda(
        `${p.nombre} ${p.categoria || ''} ${p.descripcion || ''} ${p.codigo || ''}`,
        query
      );
    });
  }, [query, categoriaSlugActiva, filtroTipoVenta, products]);

  const productosOrdenados = useMemo(() => {
    const list = [...productosFiltrados];
    if (orden === 'precio-menor') {
      return list.sort((a, b) => {
        const pA = getPrecioBase(a);
        const pB = getPrecioBase(b);
        if (pA === 0 && pB > 0) return 1;
        if (pB === 0 && pA > 0) return -1;
        return pA - pB;
      });
    }
    if (orden === 'precio-mayor') {
      return list.sort((a, b) => getPrecioBase(b) - getPrecioBase(a));
    }
    if (orden === 'nombre-az') {
      return list.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    }
    return list;
  }, [productosFiltrados, orden]);

  const productosPagina = useMemo(
    () => productosOrdenados.slice(0, limiteVisible),
    [productosOrdenados, limiteVisible]
  );

  const handleVolverCategorias = () => {
    setQuery('');
    setFiltroTipoVenta('todos');
    setOrden('relevancia');
    setLimiteVisible(PRODUCTOS_POR_PAGINA);
    setSearchParams({});
    scrollTopRespectingMotion();
  };

  const handleCambiarCategoria = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('categoria', slug);
    setSearchParams(next);
    setLimiteVisible(PRODUCTOS_POR_PAGINA);
    scrollTopRespectingMotion();
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setLimiteVisible(PRODUCTOS_POR_PAGINA);
    const next = new URLSearchParams(searchParams);
    const limpio = value.trim();
    if (limpio) {
      next.set('buscar', limpio);
    } else {
      next.delete('buscar');
      if (!next.get('categoria')) {
        next.set('categoria', 'todos');
      }
    }
    setSearchParams(next, { replace: true });
  };

  const handleClearFilters = () => {
    setQuery('');
    setFiltroTipoVenta('todos');
    setOrden('relevancia');
    setLimiteVisible(PRODUCTOS_POR_PAGINA);
    if (buscarParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('buscar');
      if (!next.get('categoria')) {
        next.set('categoria', 'todos');
      }
      setSearchParams(next);
    }
  };

  // ── VISTA A: PORTADA EDITORIAL DE CATEGORÍAS (/catalogo) ──
  if (!enVistaProductos) {
    return (
      <div className="w-full min-h-[70vh] bg-[#FAF8F5] pb-24 md:pb-16">
        <header
          className="w-full h-[180px] md:h-[230px]"
          style={{ backgroundColor: 'var(--catalog-banner-bg, #1B4332)' }}
        >
          <div className="max-w-7xl mx-auto px-5 md:px-6 pt-8 md:pt-10">
            <h1
              id="catalogo"
              className="catalog-banner-heading text-white text-4xl md:text-5xl font-extrabold uppercase tracking-tight leading-none m-0"
            >
              Categorías
            </h1>
          </div>
        </header>

        <section
          className="-mt-14 md:-mt-20 relative z-10 max-w-7xl mx-auto px-5 md:px-6"
          aria-label="Categorías del catálogo"
        >
          {categoriesLoading && categories.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="category-skeleton w-full h-44 sm:h-52 rounded-2xl bg-[#E5DFD5] animate-pulse shadow-md motion-reduce:animate-none"
                />
              ))}
            </div>
          ) : categoriesError && categories.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#e2d9cc] shadow-md p-8 text-center max-w-xl mx-auto">
              <p className="text-base font-semibold text-gray-800 mb-4">
                No pudimos cargar las categorías del catálogo en este momento.
              </p>
              <button
                type="button"
                onClick={refetchCategories}
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-sm font-semibold transition-colors"
              >
                Reintentar
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
              {categories.map((cat, idx) => (
                <CategoryCard
                  key={cat.slug}
                  category={cat}
                  to={`/catalogo?categoria=${encodeURIComponent(cat.slug)}`}
                  priority={idx < 3}
                  onSelect={() => {
                    setLimiteVisible(PRODUCTOS_POR_PAGINA);
                    scrollTopRespectingMotion();
                  }}
                />
              ))}
            </div>
          )}
        </section>

        {!categoriesLoading && products.length > 0 && (
          <div className="max-w-7xl mx-auto px-5 md:px-6 mt-12 text-center">
            <Link
              to="/catalogo?categoria=todos"
              onClick={scrollTopRespectingMotion}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-white hover:bg-[#1B4332] text-[#1B4332] hover:text-white border border-[#1B4332]/25 font-semibold text-sm md:text-base shadow-sm transition-colors duration-200"
            >
              <span>Ver todos los productos ({products.length})</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-5 md:px-6 mt-8">
          <PageCTA
            texto="¿Precisás cotización por pallets, bultos cerrados o grandes volúmenes?"
            linkTexto="Contactá a nuestro equipo comercial mayorista"
            to="/contacto"
          />
        </div>
      </div>
    );
  }

  // ── VISTA B: PRODUCTOS DE CATEGORÍA SELECCIONADA O BÚSQUEDA ──
  return (
    <div className="w-full min-h-[70vh] bg-[#FAF8F5] pb-24 md:pb-16">
      <header
        className="w-full"
        style={{ backgroundColor: 'var(--catalog-banner-bg, #1B4332)' }}
      >
        <div className="max-w-7xl mx-auto px-5 md:px-6 py-7 md:py-9">
          <button
            type="button"
            onClick={handleVolverCategorias}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-sm font-semibold transition-colors mb-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            ← Volver a Categorías
          </button>

          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
            <h1
              id="catalogo"
              className="catalog-banner-heading text-white text-3xl md:text-5xl font-extrabold uppercase tracking-tight leading-none m-0"
            >
              {tituloVistaProductos}
            </h1>

            {!productsLoading && !productsError && (
              <p className="text-white/85 text-sm md:text-base font-medium m-0">
                {productosOrdenados.length} producto{productosOrdenados.length === 1 ? '' : 's'} disponible{productosOrdenados.length === 1 ? '' : 's'}
              </p>
            )}
          </div>
        </div>
      </header>

      <section
        className="max-w-7xl mx-auto px-5 md:px-6 mt-6 mb-6"
        aria-label="Filtros y búsqueda de productos"
      >
        <div className="rounded-2xl border border-[#e2d9cc] bg-white p-4 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Buscador interno */}
            <div className="relative flex-1">
              <span
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7a7268] pointer-events-none"
                aria-hidden="true"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.3-4.3" />
                </svg>
              </span>
              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder={`Buscar en ${tituloVistaProductos}...`}
                aria-label="Buscar productos dentro de la categoría"
                className="w-full pl-10 pr-9 py-2.5 text-sm bg-[#FAF8F5] focus:bg-white text-gray-900 rounded-xl border border-[#e2d9cc] focus:border-[#1B4332] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleQueryChange('')}
                  aria-label="Borrar búsqueda actual"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-200 hover:bg-[#1B4332] hover:text-white text-gray-700 text-xs flex items-center justify-center transition-colors"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Formato y orden */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-[#FAF8F5] border border-[#e2d9cc] rounded-xl px-3 py-2">
                <label htmlFor="tipo-venta-select" className="text-xs font-bold text-gray-600">
                  Formato:
                </label>
                <select
                  id="tipo-venta-select"
                  value={filtroTipoVenta}
                  onChange={(e) => {
                    setFiltroTipoVenta(e.target.value as 'todos' | 'peso' | 'unidad');
                    setLimiteVisible(PRODUCTOS_POR_PAGINA);
                  }}
                  className="bg-transparent text-sm font-semibold text-gray-900 outline-none cursor-pointer"
                >
                  <option value="todos">Todos</option>
                  <option value="peso">Por Granel / Peso</option>
                  <option value="unidad">Envasado / Unidad</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-[#FAF8F5] border border-[#e2d9cc] rounded-xl px-3 py-2">
                <label htmlFor="sort-select" className="text-xs font-bold text-gray-600">
                  Ordenar:
                </label>
                <select
                  id="sort-select"
                  value={orden}
                  onChange={(e) => {
                    setOrden(e.target.value as TipoOrden);
                    setLimiteVisible(PRODUCTOS_POR_PAGINA);
                  }}
                  className="bg-transparent text-sm font-semibold text-gray-900 outline-none cursor-pointer"
                >
                  <option value="relevancia">Relevancia</option>
                  <option value="precio-menor">Precio: Menor a Mayor</option>
                  <option value="precio-mayor">Precio: Mayor a Menor</option>
                  <option value="nombre-az">Nombre: A - Z</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tira scrollable de categorías rápidas */}
          {categories.length > 0 && (
            <nav
              aria-label="Cambiar de categoría"
              className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin"
            >
              <button
                type="button"
                onClick={() => handleCambiarCategoria('todos')}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs md:text-sm font-semibold border transition-colors ${
                  categoriaSlugActiva === 'todos'
                    ? 'bg-[#1B4332] text-white border-[#1B4332]'
                    : 'bg-white text-gray-700 border-[#e2d9cc] hover:border-[#1B4332] hover:text-[#1B4332]'
                }`}
              >
                Todas ({products.length})
              </button>

              {categories.map((cat) => {
                const isSelected = categoriaSlugActiva === cat.slug;
                return (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => handleCambiarCategoria(cat.slug)}
                    aria-pressed={isSelected}
                    className={`whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs md:text-sm font-semibold border transition-colors ${
                      isSelected
                        ? 'bg-[#1B4332] text-white border-[#1B4332]'
                        : 'bg-white text-gray-700 border-[#e2d9cc] hover:border-[#1B4332] hover:text-[#1B4332]'
                    }`}
                  >
                    <span>{cat.nombre}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-[#FAF8F5] text-gray-600'
                      }`}
                    >
                      {cat.total_productos}
                    </span>
                  </button>
                );
              })}
            </nav>
          )}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 md:px-6">
        {productsLoading && (
          <div className="catalog-loading-section">
            <p className="status-msg">Cargando catálogo actualizado...</p>
            <div className="product-grid skeleton-grid">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="product-card skeleton-card" aria-hidden="true">
                  <div className="product-card-img-container skeleton-box skeleton-img" />
                  <div className="skeleton-content">
                    <div className="skeleton-box skeleton-line skeleton-title" />
                    <div className="skeleton-box skeleton-line skeleton-desc" />
                    <div className="skeleton-box skeleton-line skeleton-price" />
                    <div className="skeleton-box skeleton-button" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {productsError && (
          <div className="catalog-error-box">
            <p className="status-msg status-msg--error">
              Hubo un inconveniente al cargar el catálogo de productos.
            </p>
            <button
              type="button"
              className="btn-reload-catalog"
              onClick={() => window.location.reload()}
            >
              Reintentar recargar
            </button>
          </div>
        )}

        {!productsLoading && !productsError && productosOrdenados.length === 0 && (
          <div className="bg-white rounded-2xl border border-[#e2d9cc] p-10 text-center shadow-sm">
            <div
              className="w-12 h-12 rounded-2xl bg-[#FAF8F5] border border-[#E6DFD3] text-[#1B4332] flex items-center justify-center mx-auto mb-3 shadow-sm"
              aria-hidden="true"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
                <path d="M8 11h6" />
              </svg>
            </div>
            <p className="text-lg font-bold text-[#163327] mb-1">
              No encontramos productos con ese criterio
            </p>
            <p className="text-sm text-gray-600 mb-6">
              Probá limpiando los filtros o volvé a explorar todas nuestras categorías.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-5 py-2.5 rounded-full bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-sm font-semibold transition-colors"
              >
                Limpiar filtros
              </button>
              <button
                type="button"
                onClick={handleVolverCategorias}
                className="px-5 py-2.5 rounded-full bg-white hover:bg-gray-50 text-[#1B4332] border border-[#1B4332]/25 text-sm font-semibold transition-colors"
              >
                ← Volver a Categorías
              </button>
            </div>
          </div>
        )}

        {!productsLoading && !productsError && productosOrdenados.length > 0 && (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            id="lista-productos"
            role="region"
            aria-label="Lista de productos del catálogo"
          >
            {productosPagina.map((product) => (
              <ProductCard key={product.id} product={product} addToCart={addToCart} />
            ))}
          </div>
        )}

        {productosOrdenados.length > PRODUCTOS_POR_PAGINA && (
          <div className="load-more-wrapper mt-10">
            <div className="load-more-status">
              <span>
                Mostrando <strong>{productosPagina.length}</strong> de{' '}
                <strong>{productosOrdenados.length}</strong> productos
              </span>
              <div className="load-more-progress-bar">
                <div
                  className="load-more-progress-fill"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((productosPagina.length / productosOrdenados.length) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>

            {productosPagina.length < productosOrdenados.length && (
              <button
                type="button"
                className="btn-load-more"
                onClick={() => setLimiteVisible((prev) => prev + PRODUCTOS_POR_PAGINA)}
              >
                Ver más productos (+
                {Math.min(PRODUCTOS_POR_PAGINA, productosOrdenados.length - productosPagina.length)}
                ) ↓
              </button>
            )}
          </div>
        )}

        <div className="mt-10">
          <PageCTA
            texto="¿Precisás cotización por pallets, bultos cerrados o grandes volúmenes?"
            linkTexto="Contactá a nuestro equipo comercial mayorista"
            to="/contacto"
          />
        </div>
      </div>
    </div>
  );
}
