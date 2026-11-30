-- ============================================================
--  FIX: el stock no se descontaba cuando compraba un Cliente
--  (solo funcionaba si el comprador era Admin).
--
--  Causa: la política RLS "productos - admin escribe" bloquea
--  cualquier UPDATE a productos que no venga de un Admin. La app
--  intentaba descontar el stock directamente desde el navegador,
--  y Supabase lo rechazaba en silencio (sin lanzar error).
--
--  Solución: mover el descuento de stock a un trigger en la base
--  de datos. Los triggers corren con privilegios del dueño de la
--  función (SECURITY DEFINER), así que pueden actualizar
--  "productos" sin importar el rol de quien compró.
--
--  Pega TODO este archivo en: Supabase → SQL Editor → New query → Run
-- ============================================================

create or replace function public.fn_descontar_stock_venta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update productos
     set stock = stock - new.cantidad
   where id = new.producto_id;
  return new;
end;
$$;

drop trigger if exists trg_descontar_stock_venta on venta_items;
create trigger trg_descontar_stock_venta
  after insert on venta_items
  for each row execute function public.fn_descontar_stock_venta();
