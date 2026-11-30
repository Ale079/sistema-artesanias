import type { Producto } from '../types/domain';
import { UMBRAL_STOCK_BAJO } from '../types/constants';

export function estaAgotado(producto: Producto): boolean {
  return producto.stock <= 0;
}

export function esStockBajo(producto: Producto, umbral: number = UMBRAL_STOCK_BAJO): boolean {
  return producto.stock > 0 && producto.stock < umbral;
}

export function etiquetaStock(producto: Producto): string {
  if (estaAgotado(producto)) return 'Agotado';
  if (esStockBajo(producto)) return `¡Solo quedan ${producto.stock}!`;
  return `${producto.stock} disponibles`;
}
