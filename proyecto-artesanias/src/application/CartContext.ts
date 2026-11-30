import { createContext, useContext } from 'react';
import type { Producto, ItemCarrito, Venta, Tarjeta } from '../types/domain';

export interface CartContextValue {
  carrito: ItemCarrito[];
  agregarAlCarrito: (producto: Producto, cantidad?: number) => void;
  eliminarDelCarrito: (productoId: number) => void;
  cambiarCantidadCarrito: (productoId: number, delta: number) => void;
  vaciarCarrito: () => void;
  reordenar: (venta: Venta) => void;
  cantidadEnCarrito: (productoId: number) => number;
  totalCarrito: number;
  totalItemsCarrito: number;

  tarjeta: Tarjeta | null;
  guardarTarjeta: (tarjeta: Tarjeta) => Promise<void>;
  eliminarTarjeta: () => Promise<void>;
}

export const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart debe usarse dentro de <CartProvider>');
  return ctx;
}
