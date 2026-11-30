import { describe, it, expect } from 'vitest';
import { estaAgotado, esStockBajo, etiquetaStock } from '../stock';
import { hamaca, alebrije, guayabera } from './datos';

describe('stock', () => {
  it('detecta productos agotados', () => {
    expect(estaAgotado(guayabera)).toBe(true);
    expect(estaAgotado(hamaca)).toBe(false);
  });

  it('marca stock bajo por debajo del umbral (5 por defecto) pero no agotado', () => {
    expect(esStockBajo(alebrije)).toBe(true);
    expect(esStockBajo(hamaca)).toBe(false);
    expect(esStockBajo(guayabera)).toBe(false); // agotado no es "bajo"
    expect(esStockBajo({ ...hamaca, stock: 9 }, 10)).toBe(true); // umbral del inventario
  });

  it('genera la etiqueta correcta', () => {
    expect(etiquetaStock(guayabera)).toBe('Agotado');
    expect(etiquetaStock(alebrije)).toBe('¡Solo quedan 3!');
    expect(etiquetaStock(hamaca)).toBe('15 disponibles');
  });
});
