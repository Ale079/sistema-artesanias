-- ============================================================
--  Artesanías Peninsulares — Esquema de base de datos (Supabase)
--  Pega TODO este archivo en:  Supabase → SQL Editor → New query → Run
-- ============================================================

-- ---------- 1. PERFILES (datos extra de cada usuario) ----------
-- Supabase ya maneja el login en la tabla interna auth.users.
-- Aquí guardamos el nombre y el rol (Admin / Cliente).
create table if not exists profiles (
  id       uuid primary key references auth.users(id) on delete cascade,
  username text,
  nombre   text,
  email    text,
  rol      text not null default 'Cliente',   -- 'Admin' | 'Cliente'
  creado   timestamptz default now()
);

-- Cada vez que alguien se registra, se crea su perfil automáticamente.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (id, nombre, email, rol)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email, '@', 1)),
    new.email,
    'Cliente'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 2. PRODUCTOS ----------
create table if not exists productos (
  id          bigint generated always as identity primary key,
  nombre      text not null,
  categoria   text,
  precio      numeric not null default 0,
  stock       integer not null default 0,
  descripcion text,
  imagenes    text[],                      -- fotos en base64 o URLs
  creado      timestamptz default now()
);

-- ---------- 3. VENTAS (encabezado) + venta_items (renglones) ----------
create table if not exists ventas (
  id          uuid primary key default gen_random_uuid(),
  folio       text,                        -- ej. "FAC-1720000000000"
  fecha       timestamptz default now(),
  total       numeric not null default 0,
  metodo_pago text default 'Tarjeta',
  user_id     uuid references auth.users(id) on delete set null
);

create table if not exists venta_items (
  id          bigint generated always as identity primary key,
  venta_id    uuid references ventas(id) on delete cascade,
  producto_id bigint references productos(id) on delete set null,
  nombre      text not null,
  cantidad    integer not null,
  subtotal    numeric not null
);

-- ---------- 4. COMPRAS a proveedores (egresos) ----------
create table if not exists compras (
  id             uuid primary key default gen_random_uuid(),
  fecha          timestamptz default now(),
  descripcion    text,
  categoria      text,
  monto          numeric not null default 0,
  proveedor      text,
  cantidad       integer,
  precio_unitario numeric,
  producto_id    bigint references productos(id) on delete set null
);

-- ---------- 5. FAVORITOS (por usuario) ----------
create table if not exists favoritos (
  user_id     uuid references auth.users(id) on delete cascade,
  producto_id bigint references productos(id) on delete cascade,
  primary key (user_id, producto_id)
);

-- ---------- 6. TARJETAS (simuladas, una por usuario) ----------
create table if not exists tarjetas (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  numero      text,
  nombre      text,
  vencimiento text
);

-- ============================================================
--  SEGURIDAD (Row Level Security)
--  Regla general: catálogo público de lectura; escritura solo Admin;
--  cada usuario solo ve/gestiona sus propios datos.
-- ============================================================

-- Función auxiliar: ¿el usuario actual es Admin?
create or replace function public.es_admin()
returns boolean
language sql
security definer
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and rol = 'Admin'
  );
$$;

-- Activar RLS en todas las tablas
alter table profiles    enable row level security;
alter table productos   enable row level security;
alter table ventas      enable row level security;
alter table venta_items enable row level security;
alter table compras     enable row level security;
alter table favoritos   enable row level security;
alter table tarjetas    enable row level security;

-- PROFILES: cada quien ve/edita su perfil; el Admin ve todos
create policy "perfil propio - ver"    on profiles for select using (auth.uid() = id or public.es_admin());
create policy "perfil propio - editar" on profiles for update using (auth.uid() = id);

-- PRODUCTOS: todos leen; solo Admin escribe
create policy "productos - leer todos"   on productos for select using (true);
create policy "productos - admin escribe" on productos for all using (public.es_admin()) with check (public.es_admin());

-- VENTAS: el cliente crea/ve las suyas; el Admin ve todas
create policy "ventas - crear propia"  on ventas for insert with check (auth.uid() = user_id);
create policy "ventas - ver propias"   on ventas for select using (auth.uid() = user_id or public.es_admin());
create policy "venta_items - crear"    on venta_items for insert with check (
  exists (select 1 from ventas v where v.id = venta_id and v.user_id = auth.uid())
);
create policy "venta_items - ver"      on venta_items for select using (
  exists (select 1 from ventas v where v.id = venta_id and (v.user_id = auth.uid() or public.es_admin()))
);

-- COMPRAS: solo Admin
create policy "compras - solo admin"   on compras for all using (public.es_admin()) with check (public.es_admin());

-- FAVORITOS: cada usuario gestiona los suyos
create policy "favoritos - propios"    on favoritos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- TARJETAS: cada usuario gestiona la suya
create policy "tarjetas - propias"     on tarjetas for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================
--  DATOS INICIALES (los 3 productos de ejemplo)
-- ============================================================
insert into productos (nombre, categoria, precio, stock) values
  ('Hamaca de Algodón XL',      'Textiles',   1200, 15),
  ('Alebrije de Madera Grande', 'Decoración',  850,  8),
  ('Guayabera de Lino M',       'Ropa',        950, 20);

-- ============================================================
--  NOTA: Cómo convertir tu cuenta en ADMINISTRADOR
--  1) Regístrate normalmente desde la app (crea tu cuenta con tu correo).
--  2) Vuelve aquí y ejecuta (cambiando el correo por el tuyo):
--
--     update profiles set rol = 'Admin', nombre = 'Tu Nombre'
--     where email = 'tucorreo@ejemplo.com';
-- ============================================================
