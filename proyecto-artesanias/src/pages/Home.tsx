import { Search, X, Package } from 'lucide-react';
import type { Producto } from '../types/domain';
import { OPCIONES_ORDEN } from '../types/constants';
import type { SortOption } from '../types/domain';
import { useCatalog } from '../application/CatalogContext';
import { useCart } from '../application/CartContext';
import Dropdown from '../components/Dropdown';
import ProductCard from '../components/ProductCard';

interface Props {
  onSeleccionar: (producto: Producto) => void;
  onNeedLogin: () => void;
}

function Home({ onSeleccionar, onNeedLogin }: Props) {
  const {
    busqueda, setBusqueda,
    orden, setOrden,
    filtroCategoria, setFiltroCategoria,
    categorias, productosFiltrados,
    hayFiltrosActivos, limpiarFiltros,
    esFavorito, toggleFavorito,
  } = useCatalog();
  const { agregarAlCarrito, cantidadEnCarrito } = useCart();

  const manejarFavorito = async (productoId: number) => {
    const conSesion = await toggleFavorito(productoId);
    if (!conSesion) onNeedLogin();
  };

  return (
    <div className="space-y-8 md:space-y-10 animate-in fade-in duration-500">

      {/* Hero público */}
      <div className="text-center py-8 md:py-10">
        <span className="bg-stone-200 text-stone-600 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.3em]">
          Tradición Yucateca · Mérida, México
        </span>
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-serif font-bold text-stone-800 mt-6 mb-4 leading-tight">
          El arte de{' '}
          <span className="text-orange-600 italic">Yucatán</span>
        </h1>
        <p className="text-stone-500 text-lg max-w-xl mx-auto">
          Artesanías únicas, hechas a mano por artesanos locales.
        </p>
      </div>

      {/* Búsqueda + orden */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            placeholder="Buscar artesanías…"
            aria-label="Buscar productos"
            className="w-full bg-white border border-stone-200 rounded-2xl pl-11 pr-10 py-3 text-sm font-medium text-stone-700 placeholder:text-stone-400 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 transition-all"
          />
          {busqueda && (
            <button
              onClick={() => setBusqueda('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>
        <Dropdown
          ariaLabel="Ordenar productos"
          className="sm:w-60"
          value={orden}
          onChange={v => setOrden(v as SortOption)}
          options={OPCIONES_ORDEN}
        />
      </div>

      {/* Filtros de categoría */}
      <div className="flex gap-2 flex-wrap">
        {categorias.map(cat => (
          <button
            key={cat}
            onClick={() => setFiltroCategoria(cat)}
            className={`px-4 py-2 rounded-full text-sm font-bold transition-all ${filtroCategoria === cat ? 'bg-orange-600 text-white shadow-md shadow-orange-100' : 'bg-white text-stone-500 border border-stone-200 hover:border-orange-300 hover:text-orange-600'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid de productos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {productosFiltrados.map(p => (
          <ProductCard
            key={p.id}
            producto={p}
            enCarrito={cantidadEnCarrito(p.id)}
            esFavorito={esFavorito(p.id)}
            onSeleccionar={onSeleccionar}
            onToggleFavorito={manejarFavorito}
            onAgregarAlCarrito={agregarAlCarrito}
          />
        ))}
      </div>

      {productosFiltrados.length === 0 && (
        <div className="text-center py-16">
          <Package size={40} className="mx-auto mb-4 text-stone-200" />
          <p className="font-bold text-stone-400">
            {busqueda.trim() ? `Sin resultados para "${busqueda.trim()}"` : 'No hay productos en esta categoría'}
          </p>
          {hayFiltrosActivos && (
            <button
              onClick={limpiarFiltros}
              className="mt-5 inline-flex items-center gap-2 bg-orange-600 text-white px-6 py-3 rounded-2xl font-bold text-sm hover:bg-orange-700 transition-all shadow-lg shadow-orange-100"
            >
              <X size={16} /> Limpiar filtros
            </button>
          )}
        </div>
      )}

      <footer className="pt-16 text-center">
        <p className="text-[10px] text-stone-300 font-bold uppercase tracking-[0.5em]">
          Mérida • Yucatán • México
        </p>
      </footer>
    </div>
  );
}

export default Home;
