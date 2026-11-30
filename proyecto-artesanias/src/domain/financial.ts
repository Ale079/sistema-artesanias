import type { Venta, Gasto } from '../types/domain';

export function ingresosTotales(ventas: Venta[]): number {
  return ventas.reduce((acc, v) => acc + v.total, 0);
}

export function egresosTotales(gastos: Gasto[]): number {
  return gastos.reduce((acc, g) => acc + g.monto, 0);
}

export function utilidadNeta(ventas: Venta[], gastos: Gasto[]): number {
  return ingresosTotales(ventas) - egresosTotales(gastos);
}

export function ticketPromedio(ventas: Venta[]): number {
  return ventas.length > 0 ? ingresosTotales(ventas) / ventas.length : 0;
}

export function productoMasVendido(ventas: Venta[]): [string, number] {
  const conteo: Record<string, number> = {};
  ventas.forEach(v =>
    v.productos.forEach(p => {
      conteo[p.nombre] = (conteo[p.nombre] || 0) + p.cantidad;
    })
  );
  return Object.entries(conteo).sort((a, b) => b[1] - a[1])[0] ?? ['N/A', 0];
}
