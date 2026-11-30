import { createContext, useContext } from 'react';
import type { Producto, SortOption } from '../types/domain';

export interface CatalogContextValue {
  productos: Producto[];
  recargarProductos: () => Promise<void>;
  crearProducto: (p: Omit<Producto, 'id' | 'stock'>) => Promise<void>;
  actualizarProducto: (id: number, p: Omit<Producto, 'id' | 'stock'>) => Promise<void>;
  eliminarProducto: (id: number) => Promise<void>;

  favoritos: number[];
  favoritosDelUsuario: Producto[];
  esFavorito: (productoId: number) => boolean;
  /** Devuelve false si se requiere iniciar sesión. */
  toggleFavorito: (productoId: number) => Promise<boolean>;

  filtroCategoria: string;
  setFiltroCategoria: (categoria: string) => void;
  busqueda: string;
  setBusqueda: (texto: string) => void;
  orden: SortOption;
  setOrden: (orden: SortOption) => void;
  categorias: string[];
  productosFiltrados: Producto[];
  hayFiltrosActivos: boolean;
  limpiarFiltros: () => void;
}

export const CatalogContext = createContext<CatalogContextValue | null>(null);

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog debe usarse dentro de <CatalogProvider>');
  return ctx;
}
