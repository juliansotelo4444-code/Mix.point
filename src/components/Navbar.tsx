import { useState, useEffect, useMemo, useRef } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { useCartContext } from '../context/CartContext';
import type { Product } from '../types';
import { coincideBusqueda, normalizarTexto } from '../utils/slug';

function getPrecioBase(product: Product): number {
  if (product.tipoVenta === 'unidad') {
    return product.precios.unidad ?? product.precios.kg ?? 0;
  }
  if ((product.precios.kg ?? 0) > 0) return product.precios.kg;
  const primero = (Object.values(product.precios) as Array<number | undefined>).find(
    (v) => (v ?? 0) > 0
  );
  return primero ?? 0;
}

export function Navbar() {
  const { cartCount, setShowCart, products } = useCartContext();
  const navigate = useNavigate();
  const location = useLocation();

  const urlBuscar =
    location.pathname === '/catalogo'
      ? new URLSearchParams(location.search).get('buscar')?.trim() || ''
      : '';

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(urlBuscar);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [prevPath, setPrevPath] = useState(location.pathname);
  const [prevUrlBuscar, setPrevUrlBuscar] = useState(urlBuscar);

  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  // Sincronización con ruta y parámetro ?buscar= sin setState en efectos
  if (location.pathname !== prevPath) {
    setPrevPath(location.pathname);
    setMenuOpen(false);
    setDropdownOpen(false);
    setHighlightedIndex(-1);
    if (location.pathname !== '/catalogo') {
      setSearchTerm('');
    }
  }

  if (urlBuscar !== prevUrlBuscar) {
    setPrevUrlBuscar(urlBuscar);
    setSearchTerm(urlBuscar);
  }

  // Cerrar el desplegable al hacer clic fuera de ambos buscadores
  useEffect(() => {
    const handleMouseDownOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target) ?? false;
      const inMobile = mobileSearchRef.current?.contains(target) ?? false;
      if (!inDesktop && !inMobile) {
        setDropdownOpen(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleMouseDownOutside);
    return () => document.removeEventListener('mousedown', handleMouseDownOutside);
  }, []);

  const resultadosBusqueda = useMemo(() => {
    const q = searchTerm.trim();
    if (q.length < 1) return [];

    const qNorm = normalizarTexto(q);
    const getScore = (p: Product) => {
      if (normalizarTexto(p.nombre).startsWith(qNorm)) return 3;
      if (coincideBusqueda(p.nombre, q)) return 2;
      return 1;
    };

    return products
      .filter((p) =>
        coincideBusqueda(
          `${p.nombre} ${p.categoria || ''} ${p.descripcion || ''} ${p.codigo || ''}`,
          q
        )
      )
      .sort((a, b) => {
        const scoreDiff = getScore(b) - getScore(a);
        if (scoreDiff !== 0) return scoreDiff;
        const pedidosDiff = (b.total_pedidos ?? 0) - (a.total_pedidos ?? 0);
        if (pedidosDiff !== 0) return pedidosDiff;
        return a.nombre.localeCompare(b.nombre, 'es');
      });
  }, [products, searchTerm]);

  const sugerencias = useMemo(
    () => resultadosBusqueda.slice(0, 6),
    [resultadosBusqueda]
  );

  const ejecutarBusqueda = (termino: string) => {
    const q = termino.trim();
    setDropdownOpen(false);
    setMenuOpen(false);
    setHighlightedIndex(-1);
    if (q) {
      navigate(`/catalogo?buscar=${encodeURIComponent(q)}`);
    } else {
      navigate('/catalogo');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSuggestion = (product: Product) => {
    setSearchTerm(product.nombre);
    ejecutarBusqueda(product.nombre);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dropdownOpen && highlightedIndex >= 0 && sugerencias[highlightedIndex]) {
      handleSelectSuggestion(sugerencias[highlightedIndex]);
      return;
    }
    ejecutarBusqueda(searchTerm);
  };

  const handleInputChange = (value: string) => {
    setSearchTerm(value);
    setHighlightedIndex(-1);
    setDropdownOpen(value.trim().length >= 1);
  };

  const handleClearSearch = (isMobile: boolean) => {
    setSearchTerm('');
    setDropdownOpen(false);
    setHighlightedIndex(-1);
    if (location.pathname === '/catalogo' && urlBuscar) {
      const next = new URLSearchParams(location.search);
      next.delete('buscar');
      if (!next.get('categoria')) {
        next.set('categoria', 'todos');
      }
      navigate(`/catalogo?${next.toString()}`, { replace: true });
    }
    const targetRef = isMobile ? mobileInputRef : desktopInputRef;
    targetRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    if (!dropdownOpen || sugerencias.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % sugerencias.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev <= 0 ? sugerencias.length - 1 : prev - 1
      );
    }
  };

  const renderDropdown = () => {
    const q = searchTerm.trim();
    if (!dropdownOpen || q.length < 1) return null;

    return (
      <div
        role="listbox"
        aria-label="Sugerencias de búsqueda"
        className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-xl border border-gray-200 shadow-xl overflow-hidden max-h-[70vh] overflow-y-auto md:min-w-[320px]"
      >
        {sugerencias.length > 0 ? (
          <>
            <ul className="divide-y divide-gray-100 m-0 p-0 list-none">
              {sugerencias.map((product, index) => {
                const precio = getPrecioBase(product);
                const unidad = product.tipoVenta === 'unidad' ? 'c/u' : 'x kg';
                const isHighlighted = index === highlightedIndex;

                return (
                  <li
                    key={product.id}
                    role="option"
                    aria-selected={isHighlighted}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setHighlightedIndex(index)}
                      onClick={() => handleSelectSuggestion(product)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-left transition-colors ${
                        isHighlighted ? 'bg-[#f2f7ec]' : 'hover:bg-gray-50'
                      }`}
                    >
                      <img
                        src={product.imagen?.trim() || '/assets/Flyer-mix-point.png'}
                        alt={product.nombre}
                        className="w-11 h-11 rounded-lg object-cover border border-gray-100 shrink-0 bg-gray-50"
                        loading="lazy"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.onerror = null;
                          target.src = '/assets/Flyer-mix-point.png';
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gray-900 truncate m-0">
                          {product.nombre}
                        </p>
                        <p className="text-xs text-gray-500 truncate m-0">
                          {product.categoria || 'Catálogo'}
                        </p>
                      </div>
                      <span className="text-xs sm:text-sm font-bold text-[#1B4332] whitespace-nowrap shrink-0">
                        {precio > 0
                          ? `$${precio.toLocaleString('es-AR')} ${unidad}`
                          : 'A cotizar'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => ejecutarBusqueda(q)}
              className="w-full px-4 py-2.5 text-xs sm:text-sm font-bold text-[#76A33E] hover:bg-[#f2f7ec] bg-gray-50 border-t border-gray-100 transition-colors text-center"
            >
              {resultadosBusqueda.length === 1
                ? `Ver 1 resultado para "${q}" →`
                : `Ver los ${resultadosBusqueda.length} resultados para "${q}" →`}
            </button>
          </>
        ) : (
          <div className="px-4 py-5 text-center">
            <p className="text-sm text-gray-600 m-0 mb-3">
              No encontramos productos para &quot;{q}&quot;
            </p>
            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                setHighlightedIndex(-1);
                navigate('/catalogo?categoria=todos');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#76A33E] hover:bg-[#5c8030] text-white text-xs font-bold transition-colors"
            >
              Ver catálogo completo
            </button>
          </div>
        )}
      </div>
    );
  };

  const navLinkStyle = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center py-2.5 px-3 text-sm font-semibold transition-colors duration-150 border-b-2 ${
      isActive
        ? 'text-[#76A33E] border-[#76A33E]'
        : 'text-gray-700 hover:text-[#76A33E] border-transparent'
    }`;

  const drawerLinkStyle = ({ isActive }: { isActive: boolean }) =>
    `block py-3 px-4 text-base font-semibold rounded-lg transition-colors ${
      isActive
        ? 'text-[#76A33E] bg-[#f2f7ec]'
        : 'text-gray-800 hover:bg-gray-100'
    }`;

  return (
    <header className="w-full bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm font-sans">
      {/* 1. FILA SUPERIOR (Logo + Buscador amplio + Usuario + Carrito) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        {/* Lado Izquierdo: Botón Hamburguesa Móvil + Logo */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-gray-700 hover:text-[#76A33E] hover:bg-gray-100 focus:outline-none"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>

          <Link to="/" className="flex items-center gap-2.5 group">
            <img
              src="/assets/logo_mixpoint.png"
              alt="Mix Point"
              className="w-10 h-10 object-contain rounded-full shadow-sm"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-xl md:text-2xl tracking-tight text-gray-900 group-hover:text-[#76A33E] transition-colors">
                MIX POINT
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">
                Distribuidora Mayorista
              </span>
            </div>
          </Link>
        </div>

        {/* Centro / Derecha: Barra de Búsqueda Amplia */}
        <div ref={desktopSearchRef} className="flex-1 max-w-xl mx-2 hidden md:block relative">
          <form onSubmit={handleSearchSubmit} role="search" className="relative w-full">
            <button
              type="submit"
              aria-label="Buscar productos"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-[#76A33E] transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="11" cy="11" r="8" strokeWidth="2" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <input
              ref={desktopInputRef}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={searchTerm}
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => {
                if (searchTerm.trim().length >= 1) setDropdownOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Buscar frutos secos, mixes, semillas, harinas..."
              aria-label="Buscar productos"
              className="w-full pl-10 pr-28 py-2 text-sm bg-gray-50 hover:bg-gray-100/80 focus:bg-white text-gray-900 rounded-lg border border-gray-300 focus:border-[#76A33E] focus:ring-2 focus:ring-[#76A33E]/20 transition-all outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => handleClearSearch(false)}
                  aria-label="Limpiar búsqueda"
                  className="w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors text-xs"
                >
                  ✕
                </button>
              )}
              <button
                type="submit"
                className="px-3 py-1 rounded-md bg-[#76A33E] hover:bg-[#5c8030] text-white text-xs font-bold transition-colors"
              >
                Buscar
              </button>
            </div>
          </form>
          {renderDropdown()}
        </div>

        {/* Lado Derecho: Acciones (Usuario + Carrito) */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Ícono Cuenta de Usuario */}
          <Link
            to="/catalogo"
            className="flex items-center gap-1.5 p-2 rounded-lg text-gray-700 hover:text-[#76A33E] hover:bg-gray-100 transition-colors"
            title="Lista de Precios Mayorista"
            aria-label="Cuenta y Catálogo"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <span className="hidden xl:inline text-xs font-semibold uppercase tracking-wider text-gray-600">
              Mayorista
            </span>
          </Link>

          {/* Botón Carrito con Contador Circular Verde Oliva (#76A33E) */}
          <button
            onClick={() => setShowCart(true)}
            className="relative flex items-center justify-center p-2 rounded-lg text-gray-800 hover:text-[#76A33E] hover:bg-gray-100 transition-colors group"
            aria-label={`Ver carrito de compras con ${cartCount} productos`}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>

            {cartCount > 0 ? (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#76A33E] text-white text-[11px] font-black flex items-center justify-center shadow-sm ring-2 ring-white animate-in zoom-in">
                {cartCount}
              </span>
            ) : (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-gray-300 ring-2 ring-white" />
            )}
          </button>
        </div>
      </div>

      {/* 2. FILA INFERIOR (Sub-navbar): Enlaces alineados a la izquierda */}
      <div className="w-full bg-white border-t border-gray-100 hidden md:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <nav className="flex items-center gap-2 -mb-px">
            <NavLink to="/" end className={navLinkStyle}>
              Inicio
            </NavLink>
            <NavLink to="/catalogo" className={navLinkStyle}>
              Productos
            </NavLink>
            <NavLink to="/contacto" className={navLinkStyle}>
              Contacto
            </NavLink>
          </nav>

          <div className="flex items-center gap-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-emerald-800">
              <span className="w-2 h-2 rounded-full bg-[#76A33E] inline-block animate-pulse" />
              Precios Mayoristas Directos
            </span>
            <span className="text-gray-300">•</span>
            <span>Envíos CABA y GBA</span>
          </div>
        </div>
      </div>

      {/* 3. BUSCADOR EN MÓVILES Y TABLETS (Fila extra debajo del encabezado) */}
      <div ref={mobileSearchRef} className="md:hidden px-4 pb-3 pt-1 border-t border-gray-100 relative">
        <form onSubmit={handleSearchSubmit} role="search" className="relative w-full">
          <button
            type="submit"
            aria-label="Buscar productos"
            className="absolute left-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-[#76A33E] transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" strokeWidth="2" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
          <input
            ref={mobileInputRef}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={searchTerm}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => {
              if (searchTerm.trim().length >= 1) setDropdownOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Buscar productos..."
            aria-label="Buscar productos"
            className="w-full pl-9 pr-24 py-1.5 text-sm bg-gray-50 rounded-lg border border-gray-300 focus:border-[#76A33E] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            {searchTerm && (
              <button
                type="button"
                onClick={() => handleClearSearch(true)}
                aria-label="Limpiar búsqueda"
                className="w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-200 transition-colors text-xs"
              >
                ✕
              </button>
            )}
            <button
              type="submit"
              className="px-2.5 py-1 rounded-md bg-[#76A33E] hover:bg-[#5c8030] text-white text-xs font-bold transition-colors"
            >
              Buscar
            </button>
          </div>
        </form>
        {renderDropdown()}
      </div>

      {/* 4. MENÚ MÓVIL DESPLEGABLE (DRAWER) */}
      {menuOpen && (
        <div className="md:hidden bg-white border-t border-gray-200 px-4 pt-2 pb-5 space-y-1 shadow-lg animate-in slide-in-from-top-2">
          <NavLink to="/" end className={drawerLinkStyle}>
            Inicio
          </NavLink>
          <NavLink to="/catalogo" className={drawerLinkStyle}>
            Productos
          </NavLink>
          <NavLink to="/contacto" className={drawerLinkStyle}>
            Contacto
          </NavLink>
          <div className="pt-3 border-t border-gray-100 mt-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
              Atención Mayorista
            </p>
            <p className="text-sm font-semibold text-gray-800">
              WhatsApp: +54 9 11 5707-7061
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
export default Navbar;
