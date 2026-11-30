import { describe, it, expect } from 'vitest';
import {
  agregarProducto, cambiarCantidad, quitarProducto, calcularTotal, contarItems,
  cantidadEnCarrito, disponibleParaAgregar, reordenarVenta,
} from '../cart';
import { hamaca, alebrije, guayabera, venta } from './datos';

describe('carrito', () => {
  it('agrega un producto nuevo con la cantidad indicada', () => {
    const c = agregarProducto([], hamaca, 2);
    expect(c).toHaveLength(1);
    expect(c[0].cantidadSeleccionada).toBe(2);
  });

  it('suma a un producto que ya estaba en el carrito', () => {
    const c = agregarProducto(agregarProducto([], hamaca, 2), hamaca, 3);
    expect(c).toHaveLength(1);
    expect(cantidadEnCarrito(c, hamaca.id)).toBe(5);
  });

  it('nunca supera el stock disponible', () => {
    const c = agregarProducto([], alebrije, 10);
    expect(cantidadEnCarrito(c, alebrije.id)).toBe(3);
    // ya no hay nada más que agregar
    expect(agregarProducto(c, alebrije, 1)).toBe(c);
  });

  it('no agrega productos agotados', () => {
    expect(agregarProducto([], guayabera, 1)).toEqual([]);
    expect(disponibleParaAgregar(guayabera, 0)).toBe(0);
  });

  it('cambiarCantidad respeta el stock y elimina al llegar a 0', () => {
    const base = agregarProducto([], alebrije, 2);
    expect(cantidadEnCarrito(cambiarCantidad(base, alebrije.id, 1, alebrije.stock), alebrije.id)).toBe(3);
    expect(cambiarCantidad(base, alebrije.id, 5, alebrije.stock)).toBe(base); // excede stock
    expect(cambiarCantidad(base, alebrije.id, -2, alebrije.stock)).toEqual([]); // llega a 0
  });

  it('calcula total y cantidad de piezas', () => {
    const c = agregarProducto(agregarProducto([], hamaca, 2), alebrije, 1);
    expect(calcularTotal(c)).toBe(2 * 1200 + 850);
    expect(contarItems(c)).toBe(3);
    expect(calcularTotal([])).toBe(0);
  });

  it('quitarProducto elimina solo el indicado', () => {
    const c = agregarProducto(agregarProducto([], hamaca), alebrije);
    expect(quitarProducto(c, hamaca.id).map(i => i.id)).toEqual([alebrije.id]);
  });

  it('reordenarVenta vuelve a armar el carrito y omite productos que ya no existen', () => {
    const v = venta('FAC-1', '2026-03-01T10:00:00Z', [
      { nombre: 'Hamaca XL', cantidad: 2, subtotal: 2400 },
      { nombre: 'Producto descontinuado', cantidad: 1, subtotal: 100 },
    ]);
    const c = reordenarVenta([], v, [hamaca, alebrije]);
    expect(c).toHaveLength(1);
    expect(c[0].cantidadSeleccionada).toBe(2);
  });
});
