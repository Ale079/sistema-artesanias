-- ============================================================
--  HARDENING (2/2): es_admin() seguía expuesta como endpoint
--  REST (/rest/v1/rpc/es_admin) porque cualquier función en el
--  schema "public" con permiso de ejecución queda publicada
--  automáticamente por PostgREST.
--
--  Solución: mover la función a un schema "private" que la API
--  no expone. Las políticas RLS que ya la usan (profiles,
--  productos, ventas, venta_items, compras) siguen funcionando
--  igual: Postgres las referencia internamente por OID, no por
--  nombre, así que no hace falta recrear ninguna política.
--
--  Pega TODO este archivo en: Supabase → SQL Editor → New query → Run
-- ============================================================

create schema if not exists private;

alter function public.es_admin() set schema private;

grant usage on schema private to authenticated;
grant execute on function private.es_admin() to authenticated;
