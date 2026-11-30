import { supabase } from '../../supabaseClient';

const TABLA = 'favoritos';

export async function fetchFavoritos(userId: string): Promise<number[]> {
  const { data, error } = await supabase.from(TABLA).select('producto_id').eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map(r => r.producto_id as number);
}

export async function agregarFavorito(userId: string, productoId: number) {
  const { error } = await supabase.from(TABLA).insert({ user_id: userId, producto_id: productoId });
  if (error) throw error;
}

export async function quitarFavorito(userId: string, productoId: number) {
  const { error } = await supabase.from(TABLA).delete().eq('user_id', userId).eq('producto_id', productoId);
  if (error) throw error;
}
