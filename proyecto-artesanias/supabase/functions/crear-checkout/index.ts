// Crea una sesión de Stripe Checkout (modo prueba) para el carrito del usuario.
//
// El navegador SOLO manda { items: [{ producto_id, cantidad }] }. El precio y
// el stock se leen aquí, en el servidor, desde la base de datos: el cliente no
// puede alterar cuánto se cobra.
import { CORS, json, normalizarItems, clienteDeUsuario, clienteAdmin, stripe } from '../_shared/comun.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const { data: { user } } = await clienteDeUsuario(req).auth.getUser();
    if (!user) return json({ error: 'Debes iniciar sesión para pagar' }, 401);

    const { items: crudo, origen } = await req.json();
    const items = normalizarItems(crudo);
    const desdeMovil = origen === 'movil';

    // Precios y existencias reales, desde la base de datos
    const admin = clienteAdmin();
    const { data: productos, error } = await admin
      .from('productos')
      .select('id, nombre, precio, stock')
      .in('id', items.map(i => i.producto_id));
    if (error) throw error;

    const cuerpo = new URLSearchParams();
    items.forEach((it, idx) => {
      const p = productos?.find(x => x.id === it.producto_id);
      if (!p) throw new Error('Uno de los productos ya no existe');
      if (p.stock < it.cantidad) {
        throw new Error(`Stock insuficiente para "${p.nombre}" (disponibles: ${p.stock})`);
      }
      cuerpo.set(`line_items[${idx}][quantity]`, String(it.cantidad));
      cuerpo.set(`line_items[${idx}][price_data][currency]`, 'mxn');
      cuerpo.set(`line_items[${idx}][price_data][unit_amount]`, String(Math.round(Number(p.precio) * 100)));
      cuerpo.set(`line_items[${idx}][price_data][product_data][name]`, p.nombre);
    });

    const base = (Deno.env.get('SITE_URL') ?? req.headers.get('origin') ?? '').replace(/\/$/, '');
    if (!base) throw new Error('No se pudo determinar la URL del sitio (define SITE_URL)');

    cuerpo.set('mode', 'payment');
    // Web: al volver se confirma el pago allí mismo. Móvil: el pago se paga en el navegador del
    // teléfono y la app lo confirma al reanudarse; la web solo muestra "regresa a la app".
    cuerpo.set(
      'success_url',
      desdeMovil
        ? `${base}/?pago=movil&estado=exito`
        : `${base}/?pago=exito&session_id={CHECKOUT_SESSION_ID}`,
    );
    cuerpo.set('cancel_url', desdeMovil ? `${base}/?pago=movil&estado=cancelado` : `${base}/?pago=cancelado`);
    if (user.email) cuerpo.set('customer_email', user.email);
    cuerpo.set('client_reference_id', user.id);
    cuerpo.set('metadata[user_id]', user.id);
    // "id:cantidad,id:cantidad" (Stripe limita cada valor de metadata a 500 caracteres)
    cuerpo.set('metadata[items]', items.map(i => `${i.producto_id}:${i.cantidad}`).join(','));

    const sesion = await stripe('POST', '/checkout/sessions', cuerpo);
    return json({ url: sesion.url, id: sesion.id });
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});
