-- ============================================================
--  HARDENING: corrige los warnings del Security Advisor de Supabase
--
--  1) "Function Search Path Mutable" en handle_new_user y es_admin:
--     no tenían un search_path fijo. Sin esto, alguien que logre
--     crear un objeto con el mismo nombre en otro esquema podría
--     alterar el comportamiento de la función.
--
--  2) "Public/Signed-In Users Can Execute SECURITY DEFINER Function":
--     handle_new_user y fn_descontar_stock_venta SOLO deben
--     dispararse vía trigger (nunca llamarse directamente), y
--     es_admin() solo lo necesitan usuarios autenticados (las
--     políticas que la usan son sobre tablas que ya requieren
--     sesión). Se revoca ejecución directa innecesaria.
--
--  Pega TODO este archivo en: Supabase → SQL Editor → New query → Run
-- ============================================================

-- 1) Fijar search_path
alter function public.handle_new_user() set search_path = public;
alter function public.es_admin()        set search_path = public;

-- 2) Revocar ejecución directa innecesaria
-- Solo se disparan por trigger; nadie debe poder invocarlas a mano.
revoke all on function public.handle_new_user()          from public, anon, authenticated;
revoke all on function public.fn_descontar_stock_venta()  from public, anon, authenticated;

-- es_admin() la usan las políticas RLS en tablas que ya exigen sesión;
-- anon (el catálogo público) nunca la necesita.
revoke all on function public.es_admin() from public, anon;
grant execute on function public.es_admin() to authenticated;
