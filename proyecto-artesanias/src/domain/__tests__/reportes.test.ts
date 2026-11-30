import { describe, it, expect } from 'vitest';
import {
  filtrarPorRango, rotacionInventario, escaparCsv, ventasACsv, gastosACsv,
} from '../reportes';
import { venta, gasto, hamaca, alebrije, guayabera } from './datos';

const ventas = [
  venta('FAC-1', '2026-03-05T18:00:00', [{ nombre: 'Hamaca XL', cantidad: 5, subtotal: 6000 }]),
  venta('FAC-2', '2026-03-20T12:00:00', [{ nombre: 'Alebrije Grande', cantidad: 3, subtotal: 2550 }]),
  venta('FAC-3', '2026-04-02T09:30:00', [{ nombre: 'Hamaca XL', cantidad: 1, subtotal: 1200 }]),
];

describe('filtro por periodo', () => {
  it('sin rango devuelve todo', () => expect(filtrarPorRango(ventas, {})).toHaveLength(3));

  it('incluye el día inicial y el final completos', () => {
    const r = filtrarPorRango(ventas, { desde: '2026-03-05', hasta: '2026-03-20' });
    expect(r.map(v => v.id)).toEqual(['FAC-1', 'FAC-2']);
  });

  it('acepta rangos abiertos', () => {
    expect(filtrarPorRango(ventas, { desde: '2026-04-01' }).map(v => v.id)).toEqual(['FAC-3']);
    expect(filtrarPorRango(ventas, { hasta: '2026-03-10' }).map(v => v.id)).toEqual(['FAC-1']);
  });

  it('también sirve para gastos', () => {
    const g = [gasto('a', '2026-03-01T10:00:00', 10), gasto('b', '2026-05-01T10:00:00', 20)];
    expect(filtrarPorRango(g, { hasta: '2026-03-31' }).map(x => x.id)).toEqual(['a']);
  });
});

describe('rotación de inventario', () => {
  const filas = rotacionInventario(ventas, [hamaca, alebrije, guayabera]);

  it('ordena por unidades vendidas', () => {
    expect(filas.map(f => f.nombre)).toEqual(['Hamaca XL', 'Alebrije Grande', 'Guayabera M']);
  });

  it('calcula vendidas / (vendidas + stock)', () => {
    expect(filas[0]).toMatchObject({ unidadesVendidas: 6, stock: 15 });
    expect(filas[0].rotacion).toBeCloseTo((6 / 21) * 100);
    expect(filas[1].rotacion).toBeCloseTo(50); // 3 vendidas, 3 en stock
  });

  it('un producto sin ventas ni stock tiene rotación 0 (sin dividir entre cero)', () => {
    expect(filas[2]).toMatchObject({ unidadesVendidas: 0, stock: 0, rotacion: 0 });
  });
});

describe('exportación CSV', () => {
  it('escapa comas, comillas y saltos de línea', () => {
    expect(escaparCsv('simple')).toBe('simple');
    expect(escaparCsv('a,b')).toBe('"a,b"');
    expect(escaparCsv('dice "hola"')).toBe('"dice ""hola"""');
    expect(escaparCsv('l1\nl2')).toBe('"l1\nl2"');
    expect(escaparCsv(undefined)).toBe('');
    expect(escaparCsv(0)).toBe('0');
  });

  it('ventasACsv genera encabezado y una fila por venta', () => {
    const lineas = ventasACsv(ventas).split('\r\n');
    expect(lineas[0]).toBe('Folio,Fecha,Método de pago,Productos,Total');
    expect(lineas).toHaveLength(4);
    expect(lineas[1]).toContain('5x Hamaca XL');
    expect(lineas[1].endsWith(',6000')).toBe(true);
  });

  it('gastosACsv deja vacíos los campos opcionales', () => {
    const lineas = gastosACsv([gasto('a', '2026-03-01T10:00:00', 99)]).split('\r\n');
    expect(lineas[1]).toBe('2026-03-01T10:00:00,Insumo,Textiles,,,,99');
  });
});
