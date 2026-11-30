import { useEffect, useState, type ReactNode } from 'react';
import type { Producto, SortOption } from '../types/domain';
import * as productosRepo from '../infrastructure/repositories/products';
import * as favoritosRepo from '../infrastructure/repositories/favorites';
import { categoriasDisponibles, filtrarYOrdenar } from '../domain/catalog';
import { useAuth } from './AuthContext';
import { CatalogContext } from './CatalogContext';

export function CatalogProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();

  const [productos, setProductos] = useState<Producto[]>([]);
  // Favoritos guardados junto con su dueño: al cambiar de sesión se descartan solos
  const [favoritosUsuario, setFavoritosUsuario] = useState<{ usuario: string; ids: number[] } | null>(null);
  const [filtroCategoria, setFiltroCategoria] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [orden, setOrden] = useState<SortOption>('relevancia');

  const favoritos =
    currentUser && favoritosUsuario?.usuario === currentUser.username ? favoritosUsuario.ids : [];

  const recargarProductos = () =>
    productosRepo.fetchProductos().then(setProductos).catch(console.error);

  // El catálogo se carga siempre (también para invitados)
  useEffect(() => { recargarProductos(); }, []);

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username;
    favoritosRepo.fetchFavoritos(username)
      .then(ids => setFavoritosUsuario({ usuario: username, ids }))
      .catch(console.error);
  }, [currentUser]);

  const crearProducto = async (p: Omit<Producto, 'id' | 'stock'>) => {
    await productosRepo.crearProducto(p);
    await recargarProductos();
  };

  const actualizarProducto = async (id: number, p: Omit<Producto, 'id' | 'stock'>) => {
    await productosRepo.actualizarProducto(id, p);
    await recargarProductos();
  };

  const eliminarProducto = async (id: number) => {
    await productosRepo.eliminarProducto(id);
    await recargarProductos();
  };

  const esFavorito = (productoId: number) => favoritos.includes(productoId);

  const toggleFavorito = async (productoId: number): Promise<boolean> => {
    if (!currentUser) return false;
    const username = currentUser.username;
    try {
      if (esFavorito(productoId)) {
        await favoritosRepo.quitarFavorito(username, productoId);
        setFavoritosUsuario({ usuario: username, ids: favoritos.filter(id => id !== productoId) });
      } else {
        await favoritosRepo.agregarFavorito(username, productoId);
        setFavoritosUsuario({ usuario: username, ids: [...favoritos, productoId] });
      }
    } catch (e) { console.error(e); }
    return true;
  };

  const limpiarFiltros = () => { setBusqueda(''); setFiltroCategoria('Todos'); };

  return (
    <CatalogContext.Provider
      value={{
        productos,
        recargarProductos,
        crearProducto,
        actualizarProducto,
        eliminarProducto,
        favoritos,
        favoritosDelUsuario: productos.filter(p => favoritos.includes(p.id)),
        esFavorito,
        toggleFavorito,
        filtroCategoria,
        setFiltroCategoria,
        busqueda,
        setBusqueda,
        orden,
        setOrden,
        categorias: categoriasDisponibles(productos),
        productosFiltrados: filtrarYOrdenar(productos, filtroCategoria, busqueda, orden),
        hayFiltrosActivos: busqueda.trim() !== '' || filtroCategoria !== 'Todos',
        limpiarFiltros,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}
