import { supabase } from '../supabaseClient';
import type { ItemCarrito, Venta } from '../types/domain';
import { mapVenta } from './repositories/sales';

// Integración con la API externa de pagos (Stripe Checkout, modo prueba).
// El navegador nunca ve la llave secreta: todo pasa por Edge Functions de Supabase.

/** true cuando el proyecto está configurado para cobrar con Stripe (VITE_PAGOS_STRIPE=true). */
export const PAGOS_STRIPE_ACTIVOS = import.meta.env.VITE_PAGOS_STRIPE === 'true';

// Las Edge Functions responden { error } con un código HTTP de fallo; extraemos ese mensaje.
async function mensajeDeError(error: unknown): Promise<string> {
  const contexto = (error as { context?: Response })?.context;
  if (contexto && typeof contexto.json === 'function') {
    try {
      const cuerpo = await contexto.json();
      if (cuerpo?.error) return String(cuerpo.error);
    } catch { /* la respuesta no era JSON */ }
  }
  return (error as Error)?.message ?? 'Error de comunicación con el servicio de pagos';
}

/** Crea la sesión de pago y devuelve la URL de Stripe a la que hay que redirigir al cliente. */
export async function crearCheckout(carrito: ItemCarrito[]): Promise<string> {
  const items = carrito.map(i => ({ producto_id: i.id, cantidad: i.cantidadSeleccionada }));
  const { data, error } = await supabase.functions.invoke('crear-checkout', { body: { items } });
  if (error) throw new Error(await mensajeDeError(error));
  return data.url as string;
}

/** Al volver de Stripe: verifica el pago en el servidor y registra la venta. */
export async function confirmarPago(sessionId: string): Promise<Venta> {
  const { data, error } = await supabase.functions.invoke('confirmar-pago', {
    body: { session_id: sessionId },
  });
  if (error) throw new Error(await mensajeDeError(error));
  return mapVenta(data.venta);
}
