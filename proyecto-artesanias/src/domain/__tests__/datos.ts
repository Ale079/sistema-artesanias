import type { Producto, Venta, Gasto } from '../../types/domain';

export const hamaca: Producto = { id: 1, nombre: 'Hamaca XL', categoria: 'Textiles', precio: 1200, stock: 15 };
export const alebrije: Producto = { id: 2, nombre: 'Alebrije Grande', categoria: 'Decoración', precio: 850, stock: 3 };
export const guayabera: Producto = { id: 3, nombre: 'Guayabera M', categoria: 'Ropa', precio: 950, stock: 0 };

export function venta(id: string, fechaISO: string, productos: Venta['productos'], total?: number): Venta {
  return {
    id, fecha: fechaISO, fechaISO, metodoPago: 'Tarjeta', productos,
    total: total ?? productos.reduce((a, p) => a + p.subtotal, 0),
  };
}

export function gasto(id: string, fechaISO: string, monto: number): Gasto {
  return { id, fecha: fechaISO, fechaISO, descripcion: 'Insumo', categoria: 'Textiles', monto };
}
