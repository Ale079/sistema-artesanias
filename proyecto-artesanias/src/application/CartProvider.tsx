import { useEffect, useState, type ReactNode } from 'react';
import type { Producto, ItemCarrito, Venta, Tarjeta } from '../types/domain';
import * as cart from '../domain/cart';
import * as tarjetasRepo from '../infrastructure/repositories/cards';
import { CARRITO_STORAGE_KEY } from '../types/constants';
import { useAuth } from './AuthContext';
import { useCatalog } from './CatalogContext';
import { useToast } from './ToastContext';
import { CartContext } from './CartContext';

export function CartProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const { productos } = useCatalog();
  const { mostrarToast } = useToast();

  // El carrito se mantiene local (es temporal, propio de la sesión del navegador)
  const [carrito, setCarrito] = useState<ItemCarrito[]>(() => {
    const saved = localStorage.getItem(CARRITO_STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  });
  useEffect(() => {
    localStorage.setItem(CARRITO_STORAGE_KEY, JSON.stringify(carrito));
  }, [carrito]);

  // Tarjeta guardada junto con su dueño: al cambiar de sesión se descarta sola
  const [tarjetaUsuario, setTarjetaUsuario] = useState<{ usuario: string; tarjeta: Tarjeta | null } | null>(null);

  const tarjeta =
    currentUser && tarjetaUsuario?.usuario === currentUser.username ? tarjetaUsuario.tarjeta : null;

  useEffect(() => {
    if (!currentUser) return;
    const username = currentUser.username;
    tarjetasRepo.fetchTarjeta(username)
      .then(t => setTarjetaUsuario({ usuario: username, tarjeta: t }))
      .catch(console.error);
  }, [currentUser]);

  const agregarAlCarrito = (producto: Producto, cantidad = 1) => {
    const enCarrito = cart.cantidadEnCarrito(carrito, producto.id);
    if (cart.disponibleParaAgregar(producto, enCarrito) <= 0) return;
    setCarrito(prev => cart.agregarProducto(prev, producto, cantidad));
    mostrarToast(`${producto.nombre} agregado al carrito`);
  };

  const cambiarCantidadCarrito = (productoId: number, delta: number) => {
    const stock = productos.find(p => p.id === productoId)?.stock
      ?? cart.cantidadEnCarrito(carrito, productoId);
    setCarrito(prev => cart.cambiarCantidad(prev, productoId, delta, stock));
  };

  const reordenar = (venta: Venta) => {
    setCarrito(prev => cart.reordenarVenta(prev, venta, productos));
    mostrarToast('Productos agregados a tu carrito');
  };

  const guardarTarjeta = async (t: Tarjeta) => {
    if (!currentUser) return;
    await tarjetasRepo.guardarTarjeta(currentUser.username, t);
    setTarjetaUsuario({ usuario: currentUser.username, tarjeta: t });
  };

  const eliminarTarjeta = async () => {
    if (!currentUser) return;
    await tarjetasRepo.eliminarTarjeta(currentUser.username);
    setTarjetaUsuario({ usuario: currentUser.username, tarjeta: null });
  };

  return (
    <CartContext.Provider
      value={{
        carrito,
        agregarAlCarrito,
        eliminarDelCarrito: (id: number) => setCarrito(prev => cart.quitarProducto(prev, id)),
        cambiarCantidadCarrito,
        vaciarCarrito: () => setCarrito([]),
        reordenar,
        cantidadEnCarrito: (id: number) => cart.cantidadEnCarrito(carrito, id),
        totalCarrito: cart.calcularTotal(carrito),
        totalItemsCarrito: cart.contarItems(carrito),
        tarjeta,
        guardarTarjeta,
        eliminarTarjeta,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
