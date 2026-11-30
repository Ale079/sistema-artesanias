import { createClient } from '@supabase/supabase-js';

// Las credenciales se leen del archivo .env (nunca se escriben aquí directamente).
const url = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!url || !anonKey || url.includes('TU-PROYECTO')) {
  // Aviso útil durante el desarrollo si aún no se han configurado las claves.
  console.warn(
    '[Supabase] Faltan credenciales. Copia tus datos de Supabase en el archivo .env ' +
    '(VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).'
  );
}

export const supabase = createClient(url, anonKey);
