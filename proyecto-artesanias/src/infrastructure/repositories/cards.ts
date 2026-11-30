import { supabase } from '../../supabaseClient';
import type { Tarjeta } from '../../types/domain';

const TABLA = 'tarjetas';

// Una tarjeta por usuario, simulada (no se hace ningún cobro real).
// Solo se persisten los últimos 4 dígitos y la marca (nunca el PAN completo).
export async function fetchTarjeta(userId: string): Promise<Tarjeta | null> {
  const { data } = await supabase.from(TABLA).select('*').eq('user_id', userId).maybeSingle();
  if (!data) return null;
  return {
    ultimos4: data.ultimos_4 as string,
    marca: (data.marca as string) ?? 'Tarjeta',
    nombre: data.nombre as string,
    vencimiento: data.vencimiento as string,
  };
}

export async function guardarTarjeta(userId: string, t: Tarjeta) {
  const { error } = await supabase.from(TABLA).upsert({
    user_id: userId,
    ultimos_4: t.ultimos4,
    marca: t.marca,
    nombre: t.nombre,
    vencimiento: t.vencimiento,
  });
  if (error) throw error;
}

export async function eliminarTarjeta(userId: string) {
  const { error } = await supabase.from(TABLA).delete().eq('user_id', userId);
  if (error) throw error;
}
