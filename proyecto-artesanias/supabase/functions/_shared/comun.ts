// Utilidades compartidas por las Edge Functions de pago (Deno).
import { createClient } from 'npm:@supabase/supabase-js@2';

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

export interface ItemPedido {
  producto_id: number;
  cantidad: number;
}

/** Valida y agrupa (si un producto viene repetido) los renglones que manda el cliente. */
export function normalizarItems(crudo: unknown): ItemPedido[] {
  if (!Array.isArray(crudo) || crudo.length === 0 || crudo.length > 40) {
    throw new Error('El pedido no tiene productos válidos');
  }
  const acumulado = new Map<number, number>();
  for (const it of crudo) {
    const id = Number(it?.producto_id);
    const cantidad = Number(it?.cantidad);
    if (!Number.isInteger(id) || !Number.isInteger(cantidad) || cantidad <= 0 || cantidad > 999) {
      throw new Error('Renglón de pedido inválido');
    }
    acumulado.set(id, (acumulado.get(id) ?? 0) + cantidad);
  }
  return [...acumulado].map(([producto_id, cantidad]) => ({ producto_id, cantidad }));
}

/** Cliente con los privilegios del usuario que llama (para saber quién es). */
export function clienteDeUsuario(req: Request) {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } },
  );
}

/** Cliente con service_role: solo vive en el servidor, nunca llega al navegador. */
export function clienteAdmin() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
}

/** Llamada a la API REST de Stripe (application/x-www-form-urlencoded). */
export async function stripe(
  metodo: 'GET' | 'POST',
  ruta: string,
  cuerpo?: URLSearchParams,
): Promise<Record<string, any>> {
  const clave = Deno.env.get('STRIPE_SECRET_KEY');
  if (!clave) throw new Error('Falta el secreto STRIPE_SECRET_KEY');
  const resp = await fetch(`https://api.stripe.com/v1${ruta}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${clave}`,
      ...(cuerpo ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: cuerpo,
  });
  const datos = await resp.json();
  if (!resp.ok) throw new Error(datos?.error?.message ?? `Stripe respondió ${resp.status}`);
  return datos;
}
