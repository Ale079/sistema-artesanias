/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  /** 'true' = cobrar con Stripe Checkout (modo prueba); cualquier otro valor = pago simulado. */
  readonly VITE_PAGOS_STRIPE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
