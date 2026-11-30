# Pagos con Stripe (API externa, modo prueba)

Flujo implementado:

```
Navegador ──(1) items──▶ Edge Function crear-checkout ──▶ Stripe  (crea la sesión; el precio sale de la BD)
Navegador ◀─(2) URL de Stripe ──────────────────────────┘
Navegador ──▶ Stripe Checkout (el cliente captura su tarjeta AHÍ, nunca en tu app)
Navegador ◀─(3) vuelve a  /?pago=exito&session_id=cs_test_...
Navegador ──(4) session_id──▶ Edge Function confirmar-pago ──▶ Stripe (¿está pagada?)
                                      └─▶ SQL crear_venta_servicio (venta + stock, idempotente)
```

Seguridad: la llave secreta vive solo como *secret* de Supabase; el precio y el
stock se leen en el servidor; la venta se registra solo si Stripe confirma el
pago; recargar la página no duplica la venta (índice único por `session_id`).

## 1. Base de datos (una sola vez)

En Supabase → SQL Editor, en este orden (los primeros ya deberían estar aplicados):

1. `schema.sql`
2. `fix_stock_venta.sql`
3. `hardening_security_advisor.sql`
4. `hardening_es_admin_rpc.sql`
5. **`migracion_integridad.sql`** ← nuevo (crea `crear_venta`, `registrar_compra`, etc.)

## 2. Cuenta de Stripe (gratis, modo prueba)

1. Crea una cuenta en https://dashboard.stripe.com y deja activado **Modo de prueba** (Test mode).
2. Developers → API keys → copia la **Secret key** (`sk_test_...`).

## 3. Desplegar las Edge Functions

Requiere la CLI de Supabase (`npm i -g supabase` o `npx supabase`). Desde esta carpeta del proyecto:

```bash
npx supabase login
npx supabase link --project-ref <ref-de-tu-proyecto>      # el ref está en la URL de Supabase

npx supabase secrets set STRIPE_SECRET_KEY=sk_test_xxx
npx supabase secrets set SITE_URL=https://TU-SITIO.vercel.app   # URL pública de la web (sin / final)
                                                                  # para probar en local: http://localhost:5173

npx supabase functions deploy crear-checkout
npx supabase functions deploy confirmar-pago
```

`SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase solo.

## 4. Activar en la web

En `.env` (y en las variables de entorno del hosting):

```
VITE_PAGOS_STRIPE=true
```

## 5. Probar

1. Agrega productos al carrito, inicia sesión y pulsa **Pagar con tarjeta**.
2. En Stripe usa la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y CVC.
3. Al volver aparece el recibo; el stock bajó y la venta está en Reportes.
4. Otras tarjetas de prueba: `4000 0000 0000 9995` (fondos insuficientes), `4000 0000 0000 0002` (rechazada).
5. Evidencia para el reporte: captura del Dashboard de Stripe → Payments (modo prueba) con el pago.

## Notas

- La app móvil conserva el pago **simulado** (`crear_venta`): es la versión recortada del cliente.
- Para producción real, además de pasar Stripe a modo *live*, revoca la función demo:
  `revoke execute on function public.crear_venta(jsonb) from authenticated;`
  (si no, un cliente podría registrar ventas sin pagar). En ese caso la app móvil necesitaría su propio flujo de pago.
