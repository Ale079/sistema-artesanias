import { supabase } from '../../supabaseClient';
import type { Usuario, Rol } from '../../types/domain';

const TABLA = 'profiles';

export async function getPerfil(userId: string, email?: string): Promise<Usuario> {
  const { data } = await supabase.from(TABLA).select('*').eq('id', userId).maybeSingle();
  return {
    username: userId,
    nombre: (data?.nombre as string) ?? email ?? 'Usuario',
    email: (data?.email as string) ?? email,
    rol: data?.rol === 'Admin' ? 'Admin' : 'Cliente',
  };
}

export async function fetchPerfiles(): Promise<Usuario[]> {
  const { data, error } = await supabase.from(TABLA).select('*').order('creado');
  if (error) throw error;
  return (data ?? []).map(r => ({
    username: r.id as string,
    nombre: (r.nombre as string) ?? 'Usuario',
    email: (r.email as string) ?? undefined,
    rol: r.rol === 'Admin' ? 'Admin' : 'Cliente',
  }));
}

export async function cambiarRol(userId: string, rol: Rol) {
  const { error } = await supabase.from(TABLA).update({ rol }).eq('id', userId);
  if (error) throw error;
}
