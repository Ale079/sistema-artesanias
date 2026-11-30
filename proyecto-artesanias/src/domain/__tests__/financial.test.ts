import { describe, it, expect } from 'vitest';
import { ingresosTotales, egresosTotales, utilidadNeta, ticketPromedio, productoMasVendido } from '../financial';
import { venta, gasto } from './datos';

const ventas = [
  venta('FAC-1', '2026-03-01T10:00:00Z', [{ nombre: 'Hamaca XL', cantidad: 2, subtotal: 2400 }]),
  venta('FAC-2', '2026-03-02T10:00:00Z', [
    { nombre: 'Hamaca XL', cantidad: 1, subtotal: 1200 },
    { nombre: 'Alebrije Grande', cantidad: 4, subtotal: 3400 },
  ]),
];
const gastos = [gasto('c1', '2026-03-01T09:00:00Z', 1500), gasto('c2', '2026-03-02T09:00:00Z', 500)];

describe('indicadores financieros', () => {
  it('suma ingresos y egresos', () => {
    expect(ingresosTotales(ventas)).toBe(7000);
    expect(egresosTotales(gastos)).toBe(2000);
  });

  it('utilidad neta = ventas - gastos (puede ser negativa)', () => {
    expect(utilidadNeta(ventas, gastos)).toBe(5000);
    expect(utilidadNeta([], gastos)).toBe(-2000);
  });

  it('ticket promedio, y 0 sin ventas', () => {
    expect(ticketPromedio(ventas)).toBe(3500);
    expect(ticketPromedio([])).toBe(0);
  });

  it('producto estrella por unidades vendidas', () => {
    expect(productoMasVendido(ventas)).toEqual(['Alebrije Grande', 4]);
    expect(productoMasVendido([])).toEqual(['N/A', 0]);
  });
});
