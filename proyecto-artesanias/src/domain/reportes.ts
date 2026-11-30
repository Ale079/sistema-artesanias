import type { Venta, Gasto, Producto } from '../types/domain';

/** Fechas en formato 'YYYY-MM-DD' (lo que entrega <input type="date">), hora local. */
export interface RangoFechas {
  desde?: string;
  hasta?: string;
}

export function filtrarPorRango<T extends { fechaISO: string }>(items: T[], rango: RangoFechas): T[] {
  const desde = rango.desde ? new Date(`${rango.desde}T00:00:00`).getTime() : -Infinity;
  const hasta = rango.hasta ? new Date(`${rango.hasta}T23:59:59.999`).getTime() : Infinity;
  return items.filter(i => {
    const t = new Date(i.fechaISO).getTime();
    return t >= desde && t <= hasta;
  });
}

export interface FilaRotacion {
  nombre: string;
  unidadesVendidas: number;
  stock: number;
  /** Porcentaje de lo disponible (vendido + en existencia) que ya se vendió. 0 si no hay movimiento. */
  rotacion: number;
}

/** Rotación de inventario por producto: qué tanto de lo disponible se está vendiendo. */
export function rotacionInventario(ventas: Venta[], productos: Producto[]): FilaRotacion[] {
  const vendidas = new Map<string, number>();
  ventas.forEach(v =>
    v.productos.forEach(p => vendidas.set(p.nombre, (vendidas.get(p.nombre) ?? 0) + p.cantidad))
  );
  return productos
    .map(p => {
      const unidadesVendidas = vendidas.get(p.nombre) ?? 0;
      const disponible = unidadesVendidas + p.stock;
      return {
        nombre: p.nombre,
        unidadesVendidas,
        stock: p.stock,
        rotacion: disponible > 0 ? (unidadesVendidas / disponible) * 100 : 0,
      };
    })
    .sort((a, b) => b.unidadesVendidas - a.unidadesVendidas || a.nombre.localeCompare(b.nombre));
}

export function escaparCsv(valor: string | number | undefined): string {
  const texto = valor === undefined ? '' : String(valor);
  return /[",\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

function aCsv(encabezados: string[], filas: (string | number | undefined)[][]): string {
  return [encabezados, ...filas].map(f => f.map(escaparCsv).join(',')).join('\r\n');
}

export function ventasACsv(ventas: Venta[]): string {
  return aCsv(
    ['Folio', 'Fecha', 'Método de pago', 'Productos', 'Total'],
    ventas.map(v => [
      v.id,
      v.fechaISO,
      v.metodoPago,
      v.productos.map(p => `${p.cantidad}x ${p.nombre}`).join('; '),
      v.total,
    ])
  );
}

export function gastosACsv(gastos: Gasto[]): string {
  return aCsv(
    ['Fecha', 'Descripción', 'Categoría', 'Proveedor', 'Cantidad', 'Precio unitario', 'Monto'],
    gastos.map(g => [g.fechaISO, g.descripcion, g.categoria, g.proveedor, g.cantidad, g.precioUnitario, g.monto])
  );
}

export function rotacionACsv(filas: FilaRotacion[]): string {
  return aCsv(
    ['Producto', 'Unidades vendidas', 'Stock actual', 'Rotación (%)'],
    filas.map(f => [f.nombre, f.unidadesVendidas, f.stock, f.rotacion.toFixed(1)])
  );
}
