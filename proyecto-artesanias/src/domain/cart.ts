import type { Producto, ItemCarrito, Venta } from '../types/domain';

export function cantidadEnCarrito(carrito: ItemCarrito[], productoId: number): number {
  return carrito.find(item => item.id === productoId)?.cantidadSeleccionada ?? 0;
}

export function disponibleParaAgregar(producto: Producto, enCarrito: number): number {
  return Math.max(0, producto.stock - enCarrito);
}

export function agregarProducto(
  carrito: ItemCarrito[],
  producto: Producto,
  cantidad: number = 1
): ItemCarrito[] {
  const enCarrito = cantidadEnCarrito(carrito, producto.id);
  const disponible = disponibleParaAgregar(producto, enCarrito);
  if (disponible <= 0) return carrito;
  const aAgregar = Math.min(cantidad, disponible);

  if (enCarrito > 0) {
    return carrito.map(item =>
      item.id === producto.id
        ? { ...item, cantidadSeleccionada: item.cantidadSeleccionada + aAgregar }
        : item
    );
  }
  return [...carrito, { ...producto, cantidadSeleccionada: aAgregar }];
}

export function quitarProducto(carrito: ItemCarrito[], productoId: number): ItemCarrito[] {
  return carrito.filter(item => item.id !== productoId);
}

export function cambiarCantidad(
  carrito: ItemCarrito[],
  productoId: number,
  delta: number,
  stock: number
): ItemCarrito[] {
  const item = carrito.find(i => i.id === productoId);
  if (!item) return carrito;
  const nueva = item.cantidadSeleccionada + delta;
  if (nueva <= 0) return quitarProducto(carrito, productoId);
  if (nueva > stock) return carrito;
  return carrito.map(i =>
    i.id === productoId ? { ...i, cantidadSeleccionada: nueva } : i
  );
}

export function calcularTotal(carrito: ItemCarrito[]): number {
  return carrito.reduce((acc, item) => acc + item.precio * item.cantidadSeleccionada, 0);
}

export function contarItems(carrito: ItemCarrito[]): number {
  return carrito.reduce((acc, item) => acc + item.cantidadSeleccionada, 0);
}

export function reordenarVenta(
  carrito: ItemCarrito[],
  venta: Venta,
  productos: Producto[]
): ItemCarrito[] {
  return venta.productos.reduce((nuevo, linea) => {
    const producto = productos.find(p => p.nombre === linea.nombre);
    if (!producto) return nuevo;
    return agregarProducto(nuevo, producto, linea.cantidad);
  }, carrito);
}
