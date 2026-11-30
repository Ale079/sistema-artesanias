import { describe, it, expect } from 'vitest';
import { categoriasDisponibles, filtrarYOrdenar } from '../catalog';
import { hamaca, alebrije, guayabera } from './datos';

const todos = [hamaca, alebrije, guayabera];

describe('catálogo', () => {
  it('lista categorías únicas con "Todos" al inicio', () => {
    expect(categoriasDisponibles([...todos, { ...hamaca, id: 9 }])).toEqual(['Todos', 'Textiles', 'Decoración', 'Ropa']);
  });

  it('filtra por categoría y por texto (sin importar mayúsculas)', () => {
    expect(filtrarYOrdenar(todos, 'Ropa', '', 'relevancia')).toEqual([guayabera]);
    expect(filtrarYOrdenar(todos, 'Todos', '  ALEBRIJE ', 'relevancia')).toEqual([alebrije]);
    expect(filtrarYOrdenar(todos, 'Todos', 'zzz', 'relevancia')).toEqual([]);
  });

  it('ordena por precio y por nombre', () => {
    expect(filtrarYOrdenar(todos, 'Todos', '', 'precio-asc').map(p => p.precio)).toEqual([850, 950, 1200]);
    expect(filtrarYOrdenar(todos, 'Todos', '', 'precio-desc').map(p => p.precio)).toEqual([1200, 950, 850]);
    expect(filtrarYOrdenar(todos, 'Todos', '', 'nombre').map(p => p.nombre)).toEqual(['Alebrije Grande', 'Guayabera M', 'Hamaca XL']);
  });
});
