import { supabase } from '../supabaseClient';
import type { Usuario } from '../types/domain';
import { getPerfil } from './repositories/users';

export async function getUsuarioActual(): Promise<Usuario | null> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  return getPerfil(user.id, user.email ?? undefined);
}

export function onAuthChange(callback: (usuario: Usuario | null) => void) {
  const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
    const user = session?.user;
    callback(user ? await getPerfil(user.id, user.email ?? undefined) : null);
  });
  return () => data.subscription.unsubscribe();
}

export async function iniciarSesion(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function registrarse(nombre: string, email: string, password: string) {
  return supabase.auth.signUp({ email, password, options: { data: { nombre } } });
}

export async function cerrarSesion() {
  return supabase.auth.signOut();
}
