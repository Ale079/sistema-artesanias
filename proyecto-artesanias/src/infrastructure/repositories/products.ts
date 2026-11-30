import { supabase } from '../../supabaseClient';
import type { Producto } from '../../types/domain';

const TABLA = 'productos';

type Fila = Record<string, unknown>;

function mapProducto(r: Fila): Producto {
  return {
    id: r.id as number,
    nombre: r.nombre as string,
    categoria: r.categoria as string,
    precio: Number(r.precio),
    stock: r.stock as number,
    descripcion: (r.descripcion as string) ?? undefined,
    imagenes: (r.imagenes as string[]) ?? undefined,
  };
}

export async function fetchProductos(): Promise<Producto[]> {
  const { data, error } = await supabase.from(TABLA).select('*').order('id');
  if (error) throw error;
  return (data ?? []).map(mapProducto);
}

export async function crearProducto(p: Omit<Producto, 'id' | 'stock'>) {
  const { error } = await supabase.from(TABLA).insert({
    nombre: p.nombre,
    categoria: p.categoria,
    precio: p.precio,
    descripcion: p.descripcion ?? null,
    imagenes: p.imagenes ?? null,
    stock: 0,
  });
  if (error) throw error;
}

export async function actualizarProducto(id: number, p: Omit<Producto, 'id' | 'stock'>) {
  const { error } = await supabase.from(TABLA).update({
    nombre: p.nombre,
    categoria: p.categoria,
    precio: p.precio,
    descripcion: p.descripcion ?? null,
    imagenes: p.imagenes ?? null,
  }).eq('id', id);
  if (error) throw error;
}

export async function eliminarProducto(id: number) {
  const { error } = await supabase.from(TABLA).delete().eq('id', id);
  if (error) throw error;
}
