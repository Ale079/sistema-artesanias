import type { Producto, SortOption } from '../types/domain';

export function categoriasDisponibles(productos: Producto[]): string[] {
  return ['Todos', ...Array.from(new Set(productos.map(p => p.categoria)))];
}

export function filtrarYOrdenar(
  productos: Producto[],
  filtroCategoria: string,
  busqueda: string,
  orden: SortOption
): Producto[] {
  return productos
    .filter(p => filtroCategoria === 'Todos' || p.categoria === filtroCategoria)
    .filter(p => p.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()))
    .sort((a, b) => {
      if (orden === 'precio-asc') return a.precio - b.precio;
      if (orden === 'precio-desc') return b.precio - a.precio;
      if (orden === 'nombre') return a.nombre.localeCompare(b.nombre);
      return 0;
    });
}
