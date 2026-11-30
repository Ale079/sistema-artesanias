// Credenciales de Supabase (las MISMAS de la app web).
// La "anon key" es pública y segura para usar en la app cliente.
class SupabaseConfig {
  static const String url = 'https://puivyqeqvsijlmmixbdh.supabase.co';
  // true = cobrar con Stripe Checkout (modo prueba), igual que la web.
  // false = pago simulado con tarjeta guardada (solo demo).
  static const bool pagosStripe = true;

  static const String anonKey = 'sb_publishable_8FThXRM576e2ecapIUEt3w_2gqnB8_3';
}
