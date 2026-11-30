import { Heart, ShoppingBag, Package } from 'lucide-react';
import type { Producto } from '../types/domain';
import { useCatalog } from '../application/CatalogContext';
import { useCart } from '../application/CartContext';
import ProductCard from '../components/ProductCard';

interface FavoritosProps {
  onSeleccionar: (producto: Producto) => void;
  onGoToCatalog: () => void;
}

function Favoritos({ onSeleccionar, onGoToCatalog }: FavoritosProps) {
  const { favoritosDelUsuario, toggleFavorito } = useCatalog();
  const { agregarAlCarrito, cantidadEnCarrito } = useCart();

  if (favoritosDelUsuario.length === 0) {
    return (
      <div className="max-w-lg mx-auto text-center py-24 animate-in fade-in duration-500">
        <div className="bg-red-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
          <Heart size={40} className="text-red-200" />
        </div>
        <h2 className="text-2xl font-bold text-stone-800 mb-2">Sin favoritos aún</h2>
        <p className="text-stone-400 mb-8">Guarda los productos que más te gusten para encontrarlos rápido.</p>
        <button
          onClick={onGoToCatalog}
          className="flex items-center gap-2 bg-orange-600 text-white px-8 py-4 rounded-2xl font-bold mx-auto hover:bg-orange-700 transition-all shadow-lg shadow-orange-100"
        >
          <ShoppingBag size={20} /> Ver catálogo
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-stone-800 font-serif">Mis Favoritos</h1>
        <p className="text-stone-400 text-sm mt-1">
          {favoritosDelUsuario.length} producto{favoritosDelUsuario.length !== 1 ? 's' : ''} guardado{favoritosDelUsuario.length !== 1 ? 's' : ''}
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {favoritosDelUsuario.map(p => (
          <ProductCard
            key={p.id}
            producto={p}
            enCarrito={cantidadEnCarrito(p.id)}
            esFavorito
            onSeleccionar={onSeleccionar}
            onToggleFavorito={toggleFavorito}
            onAgregarAlCarrito={agregarAlCarrito}
          />
        ))}
      </div>

      <div className="pt-4">
        <button
          onClick={onGoToCatalog}
          className="flex items-center gap-2 text-sm text-stone-400 hover:text-orange-600 transition-colors font-medium"
        >
          <Package size={16} /> Ver más productos
        </button>
      </div>
    </div>
  );
}

export default Favoritos;
