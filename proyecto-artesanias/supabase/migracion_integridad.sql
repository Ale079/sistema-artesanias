-- ============================================================
--  MIGRACIÓN: integridad de ventas, compras y tarjetas
--  Ejecutar DESPUÉS de schema.sql, fix_stock_venta.sql y los dos
--  scripts hardening_*.sql.  Es idempotente (se puede correr 2 veces).
--
--  Qué corrige:
--   1) Una venta ya NO se arma desde el navegador (precio y total los
--      mandaba el cliente y se podían manipular). Ahora existe la
--      función crear_venta(), que lee el precio de la base de datos,
--      valida el stock con bloqueo de fila y guarda todo en UNA
--      transacción.
--   2) El stock ya no puede quedar negativo (CHECK + trigger que valida).
--   3) Registrar / eliminar una compra ajusta el stock dentro de la
--      misma transacción (registrar_compra / eliminar_compra), en vez
--      de leer-sumar-escribir desde el navegador.
--   4) La tabla tarjetas deja de guardar el número completo: solo
--      últimos 4 dígitos y marca.
--
--  Pega TODO este archivo en: Supabase → SQL Editor → New query → Run
-- ============================================================

create schema if not exists private;

-- ---------- 1. RESTRICCIONES DE DATOS ----------
update productos set stock = 0 where stock < 0;

alter table productos drop constraint if exists productos_stock_no_negativo;
alter table productos add  constraint productos_stock_no_negativo check (stock >= 0);

alter table productos drop constraint if exists productos_precio_no_negativo;
alter table productos add  constraint productos_precio_no_negativo check (precio >= 0);

alter table venta_items drop constraint if exists venta_items_cantidad_positiva;
alter table venta_items add  constraint venta_items_cantidad_positiva check (cantidad > 0);

-- Folio consecutivo y referencia del pago externo (idempotencia con Stripe)
create sequence if not exists seq_folio_ventas start 1001;

alter table ventas add column if not exists referencia_pago text;
create unique index if not exists uq_ventas_referencia_pago
  on ventas (referencia_pago) where referencia_pago is not null;

-- ---------- 2. TRIGGER DE STOCK (ahora valida) ----------
create or replace function public.fn_descontar_stock_venta()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update productos
     set stock = stock - new.cantidad
   where id = new.producto_id
     and stock >= new.cantidad;

  if not found then
    raise exception 'Stock insuficiente para el producto %', new.producto_id
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_descontar_stock_venta on venta_items;
create trigger trg_descontar_stock_venta
  after insert on venta_items
  for each row execute function public.fn_descontar_stock_venta();

revoke all on function public.fn_descontar_stock_venta() from public, anon, authenticated;

-- ---------- 3. CREAR VENTA (atómica, precios desde la BD) ----------
-- p_items = [{"producto_id": 1, "cantidad": 2}, ...]
create or replace function private.venta_a_json(p_venta_id uuid)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id',          v.id,
    'folio',       v.folio,
    'fecha',       v.fecha,
    'total',       v.total,
    'metodo_pago', v.metodo_pago,
    'user_id',     v.user_id,
    'venta_items', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'nombre', i.nombre, 'cantidad', i.cantidad, 'subtotal', i.subtotal)
               order by i.id)
          from venta_items i where i.venta_id = v.id), '[]'::jsonb)
  )
  from ventas v where v.id = p_venta_id;
$$;

create or replace function private.crear_venta_interna(
  p_user   uuid,
  p_items  jsonb,
  p_metodo text,
  p_ref    text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_venta ventas%rowtype;
  v_item  jsonb;
  v_prod  productos%rowtype;
  v_cant  integer;
  v_total numeric := 0;
begin
  if p_user is null then
    raise exception 'Sin sesión';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido no tiene productos';
  end if;

  -- Idempotencia: el mismo pago externo nunca genera dos ventas
  if p_ref is not null then
    select * into v_venta from ventas where referencia_pago = p_ref;
    if found then
      return private.venta_a_json(v_venta.id);
    end if;
  end if;

  insert into ventas (folio, total, metodo_pago, user_id, referencia_pago)
  values ('FAC-' || nextval('seq_folio_ventas'), 0, p_metodo, p_user, p_ref)
  returning * into v_venta;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_cant := (v_item->>'cantidad')::integer;
    if v_cant is null or v_cant <= 0 then
      raise exception 'Cantidad inválida en el pedido';
    end if;

    -- Bloquea la fila: dos compras simultáneas no pueden pasar de largo
    select * into v_prod
      from productos
     where id = (v_item->>'producto_id')::bigint
       for update;
    if not found then
      raise exception 'El producto % ya no existe', v_item->>'producto_id';
    end if;
    if v_prod.stock < v_cant then
      raise exception 'Stock insuficiente para "%" (disponibles: %)', v_prod.nombre, v_prod.stock
        using errcode = 'check_violation';
    end if;

    -- El trigger descuenta el stock al insertar el renglón
    insert into venta_items (venta_id, producto_id, nombre, cantidad, subtotal)
    values (v_venta.id, v_prod.id, v_prod.nombre, v_cant, v_prod.precio * v_cant);

    v_total := v_total + v_prod.precio * v_cant;
  end loop;

  update ventas set total = v_total where id = v_venta.id;
  return private.venta_a_json(v_venta.id);
end;
$$;

-- Pago simulado (demo): lo llama el cliente autenticado.
create or replace function public.crear_venta(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return private.crear_venta_interna(auth.uid(), p_items, 'Tarjeta', null);
end;
$$;

-- Pago confirmado por Stripe: SOLO la Edge Function (service_role) puede llamarla.
create or replace function public.crear_venta_servicio(p_user uuid, p_items jsonb, p_ref text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return private.crear_venta_interna(p_user, p_items, 'Tarjeta (Stripe)', p_ref);
end;
$$;

revoke all on function private.venta_a_json(uuid)                          from public, anon, authenticated;
revoke all on function private.crear_venta_interna(uuid, jsonb, text, text) from public, anon, authenticated;

revoke all on function public.crear_venta(jsonb)                      from public, anon;
grant  execute on function public.crear_venta(jsonb)                  to authenticated;

revoke all on function public.crear_venta_servicio(uuid, jsonb, text) from public, anon, authenticated;
grant  execute on function public.crear_venta_servicio(uuid, jsonb, text) to service_role;

-- Ya nadie inserta ventas directamente desde el navegador: solo vía función.
drop policy if exists "ventas - crear propia" on ventas;
drop policy if exists "venta_items - crear"   on venta_items;

-- ---------- 4. COMPRAS (stock en la misma transacción) ----------
create or replace function public.registrar_compra(
  p_producto_id     bigint,
  p_cantidad        integer,
  p_precio_unitario numeric,
  p_proveedor       text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prod   productos%rowtype;
  v_compra compras%rowtype;
begin
  if not exists (select 1 from profiles where id = auth.uid() and rol = 'Admin') then
    raise exception 'Solo un administrador puede registrar compras';
  end if;
  if p_cantidad is null or p_cantidad <= 0 then
    raise exception 'La cantidad debe ser mayor a 0';
  end if;
  if p_precio_unitario is null or p_precio_unitario < 0 then
    raise exception 'El precio unitario no es válido';
  end if;

  select * into v_prod from productos where id = p_producto_id for update;
  if not found then
    raise exception 'No existe el producto %', p_producto_id;
  end if;

  insert into compras (descripcion, categoria, monto, proveedor, cantidad, precio_unitario, producto_id)
  values (v_prod.nombre, v_prod.categoria, p_cantidad * p_precio_unitario,
          nullif(trim(p_proveedor), ''), p_cantidad, p_precio_unitario, v_prod.id)
  returning * into v_compra;

  update productos set stock = stock + p_cantidad where id = v_prod.id;

  return to_jsonb(v_compra);
end;
$$;

create or replace function public.eliminar_compra(p_compra_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_compra compras%rowtype;
begin
  if not exists (select 1 from profiles where id = auth.uid() and rol = 'Admin') then
    raise exception 'Solo un administrador puede eliminar compras';
  end if;

  delete from compras where id = p_compra_id returning * into v_compra;
  if not found then
    raise exception 'La compra no existe';
  end if;

  if v_compra.producto_id is not null and v_compra.cantidad is not null then
    update productos
       set stock = greatest(0, stock - v_compra.cantidad)
     where id = v_compra.producto_id;
  end if;
end;
$$;

revoke all on function public.registrar_compra(bigint, integer, numeric, text) from public, anon;
grant  execute on function public.registrar_compra(bigint, integer, numeric, text) to authenticated;
revoke all on function public.eliminar_compra(uuid) from public, anon;
grant  execute on function public.eliminar_compra(uuid) to authenticated;

-- ---------- 5. TARJETAS: solo últimos 4 + marca ----------
alter table tarjetas add column if not exists ultimos_4 text;
alter table tarjetas add column if not exists marca     text;

do $$
begin
  if exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'tarjetas' and column_name = 'numero') then
    update tarjetas
       set ultimos_4 = right(regexp_replace(coalesce(numero, ''), '\D', '', 'g'), 4),
           marca = case
                     when regexp_replace(coalesce(numero, ''), '\D', '', 'g') like '4%'        then 'Visa'
                     when regexp_replace(coalesce(numero, ''), '\D', '', 'g') ~ '^5[1-5]'      then 'Mastercard'
                     when regexp_replace(coalesce(numero, ''), '\D', '', 'g') ~ '^3[47]'       then 'Amex'
                     else 'Tarjeta'
                   end
     where ultimos_4 is null;
    alter table tarjetas drop column numero;
  end if;
end $$;

delete from tarjetas where ultimos_4 is null or ultimos_4 !~ '^[0-9]{4}$';
alter table tarjetas drop constraint if exists tarjetas_ultimos4_formato;
alter table tarjetas add  constraint tarjetas_ultimos4_formato check (ultimos_4 ~ '^[0-9]{4}$');
alter table tarjetas alter column ultimos_4 set not null;
alter table tarjetas alter column marca set default 'Tarjeta';
