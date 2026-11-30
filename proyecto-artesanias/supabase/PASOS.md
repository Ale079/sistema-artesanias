# Conexión con Supabase — pasos para ti

Ya dejé listo en el código:
- Librería `@supabase/supabase-js` instalada.
- Cliente en `src/supabaseClient.ts`.
- Archivo `.env` (para tus credenciales) y `.env.example`.
- Script de base de datos en `supabase/schema.sql`.

## ✅ Lo que TÚ tienes que hacer (una sola vez)

### 1. Crear el proyecto en Supabase
1. Entra a https://supabase.com y crea una cuenta (gratis).
2. **New project** → ponle nombre, una contraseña de base de datos y elige región cercana.
3. Espera ~2 minutos a que se cree.

### 2. Crear las tablas
1. En tu proyecto, ve a **SQL Editor** → **New query**.
2. Copia y pega TODO el contenido de `supabase/schema.sql`.
3. Presiona **Run**. Debe decir "Success".

### 2.5. Aplicar los scripts de integridad y seguridad
Después de `schema.sql`, ejecuta en este orden: `fix_stock_venta.sql`,
`hardening_security_advisor.sql`, `hardening_es_admin_rpc.sql` y
**`migracion_integridad.sql`** (ventas/compras transaccionales, tarjetas sin número
completo). Para cobrar con Stripe ver `PAGOS_STRIPE.md`.

### 3. Copiar tus credenciales al proyecto
1. En Supabase ve a **Settings → API**.
2. Copia **Project URL** y **anon public key**.
3. Pégalas en el archivo `.env` (en la raíz del proyecto):

   ```
   VITE_SUPABASE_URL=https://xxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGci....
   ```

### 3.5. (Recomendado para demo) Desactivar confirmación por correo
Para que al registrarte entres directo sin tener que confirmar el correo:
- Supabase → **Authentication** → **Sign In / Providers** → **Email** → desactiva
  **"Confirm email"** y guarda.

### 4. Crear tu usuario administrador
1. Arranca la app (`npm run dev`) y **regístrate** con tu correo desde la pantalla de Acceso.
2. Vuelve al **SQL Editor** de Supabase y ejecuta (con tu correo real):

   ```sql
   update profiles set rol = 'Admin', nombre = 'Tu Nombre'
   where email = 'tucorreo@ejemplo.com';
   ```

---

## 📋 Resumen: lo único que me tienes que pasar / confirmar

| # | Acción | Estado |
|---|--------|--------|
| 1 | Crear proyecto en Supabase | ⬜ tú |
| 2 | Ejecutar `schema.sql` en el SQL Editor | ⬜ tú |
| 3 | Poner URL + anon key en `.env` | ⬜ tú |
| 4 | Avisarme cuando esté listo | ⬜ tú |

> Cuando tengas los pasos 1–3 hechos, avísame y yo continúo conectando el
> **login, el catálogo, las ventas, las compras, favoritos y tarjetas** al
> reemplazar el `localStorage` por Supabase en el código.

**Importante:** el archivo `.env` con tus claves NO se sube a git (ya está protegido en `.gitignore`).
