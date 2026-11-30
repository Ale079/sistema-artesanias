import type { SortOption } from './domain';

export const CATEGORIAS = ['Textiles', 'Decoración', 'Ropa', 'Cerámica', 'Joyas'];

export const OPCIONES_ORDEN: { value: SortOption; label: string }[] = [
  { value: 'relevancia', label: 'Ordenar por…' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
  { value: 'nombre', label: 'Nombre (A-Z)' },
];

export const PAGINAS_ADMIN = ['inventario', 'compras', 'reportes', 'usuarios'];

export const TOAST_DURACION_MS = 2500;
export const MAX_IMAGEN_SIZE_BYTES = 2 * 1024 * 1024;
export const MIN_PASSWORD_LENGTH = 6;
export const UMBRAL_STOCK_BAJO = 5;
export const UMBRAL_STOCK_BAJO_INVENTARIO = 10;
export const CARRITO_STORAGE_KEY = 'artesanias_carrito';
