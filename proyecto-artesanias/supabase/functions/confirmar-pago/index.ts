// Confirma un pago de Stripe y registra la venta.
//
// Al volver de Stripe, el navegador manda { session_id }. Aquí se le pregunta
// a Stripe (con la llave secreta) si la sesión realmente está pagada; el
// navegador no puede "decir" que pagó. La venta se guarda con la función SQL
// crear_venta_servicio, que es idempotente por session_id: recargar la página
// o confirmar dos veces nunca duplica la venta.
import { CORS, json, normalizarItems, clienteDeUsuario, clienteAdmin, stripe } from '../_shared/comun.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const { data: { user } } = await clienteDeUsuario(req).auth.getUser();
    if (!user) return json({ error: 'Debes iniciar sesión' }, 401);

    const { session_id } = await req.json();
    if (typeof session_id !== 'string' || !session_id.startsWith('cs_')) {
      return json({ error: 'Sesión de pago inválida' }, 400);
    }

    const sesion = await stripe('GET', `/checkout/sessions/${encodeURIComponent(session_id)}`);

    if (sesion.metadata?.user_id !== user.id) {
      return json({ error: 'Este pago pertenece a otra cuenta' }, 403);
    }
    if (sesion.payment_status !== 'paid') {
      return json({ error: 'El pago aún no está confirmado', estado: sesion.payment_status }, 402);
    }

    const items = normalizarItems(
      String(sesion.metadata?.items ?? '').split(',').filter(Boolean).map(par => {
        const [producto_id, cantidad] = par.split(':');
        return { producto_id: Number(producto_id), cantidad: Number(cantidad) };
      }),
    );

    const admin = clienteAdmin();
    const { data, error } = await admin.rpc('crear_venta_servicio', {
      p_user: user.id,
      p_items: items,
      p_ref: sesion.id,
    });

    if (error) {
      // Cobrado pero sin existencias (carrera entre dos compradores): se reembolsa.
      if (error.code === '23514' && sesion.payment_intent) {
        await stripe('POST', '/refunds', new URLSearchParams({ payment_intent: sesion.payment_intent }));
        return json({
          error: 'Otro cliente compró las últimas piezas mientras pagabas. Se reembolsó tu pago.',
          reembolsado: true,
        }, 409);
      }
      throw error;
    }
    return json({ venta: data });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});
