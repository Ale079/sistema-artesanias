# Análisis y Plan de Refactorización — Artesanías Peninsulares

## Resumen Ejecutivo

El proyecto es funcional pero concentra casi toda la lógica en **2 archivos**: `App.tsx` (795 líneas, God Component) y `api.ts` (287 líneas, monolithic data layer). Las páginas son relativamente delgadas pero tienen violaciones de DRY, Primitive Obsession y Arrow Code. `api.ts` importa tipos desde `App.tsx`, creando una **dependencia circular conceptual** (infraestructura depende de presentación).

---

## 1. Stack Tecnológico

| Componente | Tecnología |
|---|---|
| **Lenguaje** | TypeScript 6.0.2 |
| **UI** | React 19.2.4 |
| **Build Tool** | Vite 8.0.4 |
| **Estilos** | Tailwind CSS 4.2.2 |
| **Iconos** | Lucide React 1.8.0 |
| **Backend** | Supabase 2.110.0 (PostgreSQL + Auth) |
| **Calidad** | ESLint 9 + TypeScript Strict |

---

## 2. Estructura Actual del Proyecto

```
src/
├── components/
│   ├── Dropdown.tsx            (65 lines)
│   └── ImagenProducto.tsx      (29 lines)
├── pages/
│   ├── Compras.tsx             (253 lines)
│   ├── Favoritos.tsx           (103 lines)
│   ├── Inventario.tsx          (298 lines)
│   ├── Login.tsx               (231 lines)
│   ├── MisPedidos.tsx          (89 lines)
│   ├── ProductoDetalle.tsx     (183 lines)
│   ├── Reportes.tsx            (151 lines)
│   ├── Usuarios.tsx            (83 lines)
│   └── Ventas.tsx              (406 lines)
├── api.ts                      (287 lines) ← Capa de datos monolítica
├── App.tsx                     (795 lines) ← GOD COMPONENT
├── index.css
├── main.tsx
├── supabaseClient.ts           (15 lines)
└── vite-env.d.ts
```

---

## 3. Análisis Completo de Violaciones

### 3.1 `src/App.tsx` (795 líneas)

| Principio Violado | Línea(s) | Problema |
|---|---|---|
| **SRP (God Component)** | 77-793 | Un solo componente maneja: routing, auth, catálogo, carrito, favoritos, filtros, notificaciones, dashboard admin, CRUD de productos/compras/ventas/usuarios |
| **DIP** | 117-141 | Dependencia directa de `api.fetchProductos()`, `api.getUsuarioActual()` sin abstracción |
| **DRY** | 329-397 vs 441-483 | Menú desktop y mobile con estructura casi idéntica |
| **DRY** | 614-661 | Product card duplicado en `Favoritos.tsx:40-89` |
| **Arrow Code** | 313-792 | JSX con 5+ niveles de anidamiento (condiciones ternarias + maps + if ternarios) |
| **Primitive Obsession** | 78, 103-105 | `page` como string, filtros como strings sueltos |
| **Magic Number** | 113 | `2500` (toast duration) sin constante |
| **Long Function** | 77-793 | Función App() con ~700 líneas |
| **Feature Envy** | 240-251, 254-263 | Lógica de negocio (stock update) mezclada con UI |

### 3.2 `src/api.ts` (287 líneas)

| Principio Violado | Línea(s) | Problema |
|---|---|---|
| **DIP (invertido)** | 2 | `import type { ... } from './App'` — capa de datos depende de capa de presentación |
| **SRP** | 58-287 | Un solo archivo maneja: auth, productos, ventas, compras, favoritos, tarjetas, usuarios |
| **Magic Strings** | Todo | Nombres de tablas Supabase hardcodeados |
| **CQS** | 149-186 | `crearVenta()` es comando + consulta a la vez |

### 3.3 Páginas

| Archivo | Principio Violado | Línea(s) | Problema |
|---|---|---|---|
| `Inventario.tsx` | Primitive Obsession | 12-18, 274-279 | `precio` como string; categorías hardcodeadas |
| `Ventas.tsx` | Long Parameter List | 18-29 | 9 props — smell de Feature Envy |
| `Ventas.tsx` | DRY | 348-353 vs 383-388 | Layout de recibo impreso duplicado |
| `Compras.tsx` | DRY | 29-37 | Outside-click handler duplicado (idéntico a `Dropdown.tsx:23-29`) |
| `Compras.tsx` | Arrow Code | 104-124 | Dropdown personalizado con anidamiento |
| `Login.tsx` | DRY | Input pattern | 4 inputs con estructura casi idéntica |
| `Reportes.tsx` | Arrow Code | 19-23 | `forEach` + `reduce` mezclados en expresión |
| `Favoritos.tsx` | DRY | 40-89 | Product card duplicado de `App.tsx:614-661` |
| `Dropdown.tsx` | YAGNI | 4-7 | Interface `OpcionDropdown` exportada pero solo usada localmente |

### 3.4 `src/supabaseClient.ts` (15 líneas)

Sin violaciones graves. Archivo bien factorizado.

---

## 4. Estrategia de Refactorización

### Filosofía

Dividir en capas limpias (Dominio → Aplicación → Infraestructura → Presentación) sin over-engineering. Cada capa con dependencias unidireccionales.

```
src/
├── types/                   ← Value Objects + Interfaces (cero dependencias)
│   ├── domain.ts            (Producto, ItemCarrito, Venta, Gasto, Usuario, Tarjeta)
│   └── constants.ts         (CATEGORIES, SORT_OPTIONS, TOAST_MS)
│
├── domain/                  ← Lógica pura de negocio (sin React, sin Supabase)
│   ├── cart.ts              (addToCart, removeFromCart, canAddToCart)
│   ├── stock.ts             (isLowStock, isOutOfStock, availableStock)
│   └── financial.ts         (calculateRevenue, calcTopProduct)
│
├── infrastructure/          ← Adaptadores a Supabase (implementan interfaces)
│   ├── repositories/
│   │   ├── products.ts      (CRUD productos)
│   │   ├── sales.ts         (ventas + venta_items)
│   │   ├── purchases.ts     (compras)
│   │   ├── favorites.ts     (favoritos)
│   │   ├── cards.ts         (tarjetas)
│   │   └── users.ts         (perfiles + auth)
│   └── auth.ts
│
├── application/             ← Hooks React + Context (orquestación)
│   ├── AuthContext.tsx       (useAuth hook)
│   ├── CartContext.tsx       (useCart hook)
│   ├── CatalogContext.tsx    (useCatalog hook)
│   └── AdminContext.tsx      (useAdmin hook)
│
├── components/              ← UI reutilizable
│   ├── ProductCard.tsx       (extraído del catálogo y favoritos)
│   ├── Navbar.tsx            (extraído de App.tsx)
│   ├── Toast.tsx             (sistema de notificaciones)
│   └── ... (los existentes)
│
├── pages/                   ← Páginas "tontas" (leen de context/hooks)
│   ├── Home.tsx              (catálogo público)
│   ├── AdminHome.tsx         (dashboard admin)
│   └── ... (los existentes, simplificados)
│
├── App.tsx                  ← Routing + Providers layout (delgado, <100 líneas)
├── main.tsx
├── supabaseClient.ts        ← Sin cambios
└── index.css
```

### Decisiones Arquitectónicas

| Decisión | Alternativa | Trade-off | Decisión Final |
|---|---|---|---|
| **React Context** vs Zustand/Redux | Estado global con librería externa | Context es suficiente para este tamaño; evita dependencia extra (YAGNI) | ✅ React Context (KISS) |
| **Funciones puras** en `domain/` vs clases | Clases con métodos | Más simple, mejor testabilidad, sin estado mutable | ✅ Funciones puras |
| **Archivos separados** por entidad en repositories/ | Un solo `api.ts` | SRP mejora mantenibilidad aunque aumenta número de archivos | ✅ Repositorios separados |
| **State-based routing** vs React Router | react-router-dom | El routing actual es simple; añadir Router sería over-engineering | ✅ Mantener state-based (YAGNI) |
| **Tipos en carpeta separada** vs en App.tsx | Re-export desde App.tsx | Rompe dependencia circular y permite que infraestructura no dependa de UI | ✅ `types/` separado |

---

## 5. Plan de Implementación Paso a Paso

### Paso 1: Crear `src/types/domain.ts`

```ts
export interface Producto {
  id: number;
  nombre: string;
  categoria: Categoria;
  precio: Money;
  stock: number;
  descripcion?: string;
  imagenes?: string[];
}

export interface ItemCarrito {
  producto: Producto;
  cantidadSeleccionada: number;
}

export interface Venta {
  id: string;
  fecha: string;
  total: number;
  metodoPago: string;
  productos: { nombre: string; cantidad: number; subtotal: number }[];
  username?: string;
}

export interface Gasto {
  id: string;
  fecha: string;
  descripcion: string;
  monto: number;
  categoria: string;
  proveedor?: string;
  cantidad?: number;
  precioUnitario?: number;
  productoId?: number;
}

export interface Usuario {
  username: string;
  nombre: string;
  email?: string;
  rol: 'Admin' | 'Cliente';
}

export interface Tarjeta {
  numero: string;
  nombre: string;
  vencimiento: string;
}

export type Categoria = 'Textiles' | 'Decoración' | 'Ropa' | 'Cerámica' | 'Joyas';
export type Money = number;
export type SortOption = 'relevancia' | 'precio-asc' | 'precio-desc' | 'nombre';
export type Page = 'home' | 'inventario' | 'compras' | 'reportes' | 'usuarios' | 'ventas' | 'login' | 'favoritos' | 'pedidos';
```

**Qué cambia**: `Categoria` y `Page` pasan de strings a tipos específicos. `ItemCarrito` ahora encapsula `producto` como objeto anidado (no spread). Elimina la dependencia circular.

### Paso 2: Crear `src/types/constants.ts`

```ts
import type { Categoria, SortOption } from './domain';

export const CATEGORIAS: Categoria[] = ['Textiles', 'Decoración', 'Ropa', 'Cerámica', 'Joyas'];

export const OPCIONES_ORDEN: { value: SortOption; label: string }[] = [
  { value: 'relevancia', label: 'Ordenar por…' },
  { value: 'precio-asc', label: 'Precio: menor a mayor' },
  { value: 'precio-desc', label: 'Precio: mayor a menor' },
  { value: 'nombre', label: 'Nombre (A-Z)' },
];

export const TOAST_DURACION_MS = 2500;
export const MAX_IMAGEN_SIZE_BYTES = 2 * 1024 * 1024;
export const MIN_PASSWORD_LENGTH = 6;
```

**Qué cambia**: Elimina magic numbers/strings. Centraliza cambios de configuración.

### Paso 3: Crear `src/domain/cart.ts`

```ts
import type { Producto, ItemCarrito } from '../types/domain';

export function canAddToCart(producto: Producto, enCarrito: number): boolean {
  return producto.stock > enCarrito;
}

export function availableToAdd(producto: Producto, enCarrito: number): number {
  return Math.max(0, producto.stock - enCarrito);
}

export function addToCart(
  carrito: ItemCarrito[],
  producto: Producto,
  cantidad: number = 1
): ItemCarrito[] {
  const idx = carrito.findIndex(item => item.producto.id === producto.id);
  const enCarrito = idx >= 0 ? carrito[idx].cantidadSeleccionada : 0;
  const disponible = availableToAdd(producto, enCarrito);
  if (disponible <= 0) return carrito;
  const aAgregar = Math.min(cantidad, disponible);

  if (idx >= 0) {
    return carrito.map((item, i) =>
      i === idx ? { ...item, cantidadSeleccionada: item.cantidadSeleccionada + aAgregar } : item
    );
  }
  return [...carrito, { producto, cantidadSeleccionada: aAgregar }];
}

export function removeFromCart(carrito: ItemCarrito[], productoId: number): ItemCarrito[] {
  return carrito.filter(item => item.producto.id !== productoId);
}

export function updateCantidad(
  carrito: ItemCarrito[],
  productoId: number,
  delta: number,
  stock: number
): ItemCarrito[] {
  const item = carrito.find(i => i.producto.id === productoId);
  if (!item) return carrito;
  const nueva = item.cantidadSeleccionada + delta;
  if (nueva <= 0) return carrito.filter(i => i.producto.id !== productoId);
  if (nueva > stock) return carrito;
  return carrito.map(i =>
    i.producto.id === productoId ? { ...i, cantidadSeleccionada: nueva } : i
  );
}

export function calcularTotal(carrito: ItemCarrito[]): number {
  return carrito.reduce(
    (acc, item) => acc + item.producto.precio * item.cantidadSeleccionada,
    0
  );
}

export function totalItems(carrito: ItemCarrito[]): number {
  return carrito.reduce((acc, item) => acc + item.cantidadSeleccionada, 0);
}
```

**Qué cambia**: Toda la lógica de carrito (antes inline en `App.tsx:174-213`) pasa a funciones puras, testeables, sin dependencia de React.

### Paso 4: Crear `src/domain/stock.ts`

```ts
import type { Producto } from '../types/domain';

export function isOutOfStock(producto: Producto): boolean {
  return producto.stock <= 0;
}

export function isLowStock(producto: Producto, threshold: number = 5): boolean {
  return producto.stock > 0 && producto.stock < threshold;
}

export function stockLabel(producto: Producto): string {
  if (producto.stock <= 0) return 'Agotado';
  if (producto.stock < 5) return `¡Solo quedan ${producto.stock}!`;
  return `${producto.stock} disponibles`;
}
```

**Qué cambia**: Extrae la lógica de etiquetas de stock repetida en 3 lugares (`App.tsx:644-645`, `Favoritos.tsx:72-73`, `ProductoDetalle.tsx:138-140`).

### Paso 5: Crear `src/domain/financial.ts`

```ts
import type { Venta, Gasto } from '../types/domain';

export function ingresosTotales(ventas: Venta[]): number {
  return ventas.reduce((acc, v) => acc + v.total, 0);
}

export function egresosTotales(gastos: Gasto[]): number {
  return gastos.reduce((acc, g) => acc + g.monto, 0);
}

export function utilidadNeta(ventas: Venta[], gastos: Gasto[]): number {
  return ingresosTotales(ventas) - egresosTotales(gastos);
}

export function ticketPromedio(ventas: Venta[]): number {
  return ventas.length > 0 ? ingresosTotales(ventas) / ventas.length : 0;
}

export function productoMasVendido(ventas: Venta[]): [string, number] {
  const conteo: Record<string, number> = {};
  ventas.forEach(v =>
    v.productos.forEach(p => {
      conteo[p.nombre] = (conteo[p.nombre] || 0) + p.cantidad;
    })
  );
  return Object.entries(conteo).sort((a, b) => b[1] - a[1])[0] ?? ['N/A', 0];
}
```

**Qué cambia**: `Reportes.tsx:10-23` se vuelve funciones puras y testeables.

### Paso 6: Separar `src/api.ts` en `src/infrastructure/`

La capa de infraestructura se divide en 7 archivos:

| Archivo | Responsabilidad | Tablas Supabase |
|---|---|---|
| `infrastructure/auth.ts` | Autenticación | `auth.users` |
| `infrastructure/repositories/products.ts` | CRUD productos | `productos` |
| `infrastructure/repositories/sales.ts` | Ventas + items | `ventas`, `venta_items` |
| `infrastructure/repositories/purchases.ts` | Compras | `compras` |
| `infrastructure/repositories/favorites.ts` | Favoritos | `favoritos` |
| `infrastructure/repositories/cards.ts` | Tarjetas | `tarjetas` |
| `infrastructure/repositories/users.ts` | Perfiles/usuarios | `profiles` |

**Qué cambia**: `api.ts` desaparece. Cada repositorio importa solo de `types/domain`. La dependencia circular se rompe porque `types/` no importa nada del proyecto. SRP se aplica (cada archivo = 1 entidad).

### Paso 7: Crear Contextos de Aplicación

| Contexto | Estado que Provee | Dependencias |
|---|---|---|
| `AuthContext.tsx` | `currentUser`, `authReady`, `login()`, `logout()`, `register()` | `infrastructure/auth.ts` |
| `CartContext.tsx` | `carrito`, `agregar()`, `quitar()`, `cambiarCantidad()`, `vaciar()`, `total`, `totalItems` | `domain/cart.ts`, `localStorage` |
| `CatalogContext.tsx` | `productos`, `favoritos`, `filtroCategoria`, `busqueda`, `orden`, `productosFiltrados`, `toggleFavorito()`, filtros | `infrastructure/repositories/products.ts`, `infrastructure/repositories/favorites.ts` |
| `AdminContext.tsx` | `ventas`, `gastos`, `perfiles`, `registrarVenta()`, `registrarCompra()`, `eliminarCompra()`, `cambiarRol()` | `infrastructure/repositories/sales.ts`, `purchases.ts`, `users.ts` |

### Paso 8: Extraer `ProductCard.tsx`

Componente unificado para mostrar un producto en cuadrícula. Reemplaza la repetición del layout de card en 3 lugares (catálogo, favoritos, y cualquier vista futura).

### Paso 9: Extraer `Navbar.tsx` y `Toast.tsx`

**Navbar.tsx**: Lee del contexto (`currentUser`, `totalItemsCarrito`, `favoritos`). Renderiza menú desktop y mobile unificados (~180 líneas extraídas de `App.tsx`).

**Toast.tsx**: Componente autónomo con timer. Lee de un simple estado global o contexto de notificaciones.

### Paso 10: `App.tsx` Final (~70 líneas)

```tsx
function App() {
  const [page, setPage] = useState<Page>('home');
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);

  return (
    <AuthProvider>
      <CatalogProvider>
        <CartProvider>
          <AdminProvider>
            <div className="min-h-screen ...">
              <Navbar page={page} onNavigate={setPage} />
              <main>
                <PagesRouter page={page} onNavigate={setPage} />
              </main>
              <ProductoDetalleModal
                producto={productoSeleccionado}
                onClose={() => setProductoSeleccionado(null)}
              />
              <Toast />
            </div>
          </AdminProvider>
        </CartProvider>
      </CatalogProvider>
    </AuthProvider>
  );
}
```

**Qué cambia**: De 795 líneas a ~70. Cada provider inyecta dependencias vía Context. App solo orquesta layout y routing.

---

## 6. Archivos Resultantes

### Archivos que se Crean (18)

| Archivo | Líneas estimadas | Propósito |
|---|---|---|
| `src/types/domain.ts` | ~70 | Interfaces y type aliases de dominio |
| `src/types/constants.ts` | ~20 | Constantes de configuración |
| `src/domain/cart.ts` | ~55 | Lógica pura del carrito |
| `src/domain/stock.ts` | ~20 | Lógica pura de stock |
| `src/domain/financial.ts` | ~25 | Lógica pura financiera |
| `src/infrastructure/auth.ts` | ~40 | Adaptador de autenticación Supabase |
| `src/infrastructure/repositories/products.ts` | ~45 | Repositorio de productos |
| `src/infrastructure/repositories/sales.ts` | ~55 | Repositorio de ventas |
| `src/infrastructure/repositories/purchases.ts` | ~35 | Repositorio de compras |
| `src/infrastructure/repositories/favorites.ts` | ~20 | Repositorio de favoritos |
| `src/infrastructure/repositories/cards.ts` | ~25 | Repositorio de tarjetas |
| `src/infrastructure/repositories/users.ts` | ~25 | Repositorio de usuarios |
| `src/application/AuthContext.tsx` | ~60 | Contexto de autenticación |
| `src/application/CartContext.tsx` | ~65 | Contexto de carrito |
| `src/application/CatalogContext.tsx` | ~90 | Contexto de catálogo |
| `src/application/AdminContext.tsx` | ~70 | Contexto de administración |
| `src/components/ProductCard.tsx` | ~55 | Componente de card de producto |
| `src/pages/AdminHome.tsx` | ~60 | Dashboard admin (extraído de App.tsx) |

### Archivos que se Modifican (11)

| Archivo | Líneas (antes → después) | Cambio principal |
|---|---|---|
| `src/App.tsx` | 795 → ~70 | Elimina toda la lógica; solo providers + routing |
| `src/pages/Inventario.tsx` | 298 → ~250 | Usa tipos de `types/domain`, constantes de `types/constants` |
| `src/pages/Ventas.tsx` | 406 → ~320 | Usa `CartContext`, extrae receipt a componente |
| `src/pages/Compras.tsx` | 253 → ~200 | Usa `AdminContext`, elimina dropdown duplicado |
| `src/pages/Favoritos.tsx` | 103 → ~55 | Usa `ProductCard` en lugar de layout duplicado |
| `src/pages/ProductoDetalle.tsx` | 183 → ~170 | Usa `stockLabel()` de `domain/stock` |
| `src/pages/MisPedidos.tsx` | 89 → ~80 | Simplifica props, usa contextos |
| `src/pages/Reportes.tsx` | 151 → ~130 | Usa funciones de `domain/financial` |
| `src/pages/Login.tsx` | 231 → ~180 | Extrae validación a funciones, usa constantes |
| `src/pages/Usuarios.tsx` | 83 → ~80 | Usa `AdminContext` |
| `src/components/Dropdown.tsx` | 65 → 65 | Sin cambios |

### Archivos que se Eliminan (1)

| Archivo | Líneas | Razón |
|---|---|---|
| `src/api.ts` | 287 | Dividido en 7 archivos de infraestructura |

### Archivos sin Cambios (4)

| Archivo | Líneas |
|---|---|
| `src/supabaseClient.ts` | 15 |
| `src/main.tsx` | 10 |
| `src/components/ImagenProducto.tsx` | 29 |
| `src/index.css` | 1 |

---

## 7. Resumen de Principios Aplicados

| Principio | Dónde se Aplica | Cómo |
|---|---|---|
| **SRP** | `App.tsx` → múltiples archivos | Cada archivo tiene 1 responsabilidad (tipos, dominio, repositorio, contexto, componente, página) |
| **DIP** | `api.ts` → `repositories/` | Infraestructura ya no depende de presentación; App depende de hooks abstractos (contextos) |
| **DRY** | `ProductCard` | Código de card de producto unificado en 1 componente en lugar de 3 copias |
| **DRY** | `Navbar`, `Toast` | Componentes extraídos, no repetidos inline en App.tsx |
| **OCP** | `types/constants`, `domain/` | Nuevas categorías = nuevo string en array; nuevo cálculo = nueva función pura |
| **KISS** | `domain/` | Funciones puras simples sin clases ni jerarquías |
| **Pure Functions** | `domain/cart`, `stock`, `financial` | Sin efectos secundarios, mismas entradas = mismas salidas |
| **Avoid Primitive Obsession** | `types/constants` | `Categoria`, `Page`, `SortOption` como tipos; magic numbers eliminados |
| **Linear Code Flow** | `App.tsx` final | ~70 líneas que se leen de arriba abajo sin saltos |
| **SOC** | `domain/application/infrastructure/presentation` | Separación clara en 4 capas con dependencias unidireccionales |
| **Small Functions** | Todos los archivos | Ninguna función > 25 líneas |
| **Avoid Magic Numbers/Strings** | `types/constants.ts` | `TOAST_DURACION_MS`, `CATEGORIAS`, `MIN_PASSWORD_LENGTH` como constantes |
| **Information Hiding** | `repositories/` | Lógica de Supabase encapsulada, expone solo async functions |
| **Testability** | `domain/` | Lógica pura testeable sin mocks ni React |
| **YAGNI** | Decisión de routing | Se mantiene state-based routing; no se añade React Router |
| **Explicit Dependencies** | Contextos | Dependencias inyectadas vía Providers, no globales ni singletons |
| **Immutable Data** | `domain/cart.ts` | Funciones retornan nuevos arrays, no mutan el original |

---

## 8. Convenciones para el Código Refactorizado

- **Nombres en español** para funciones de dominio (`agregarAlCarrito`, `calcularTotal`) — alineado con el negocio y el código existente
- **Nombres en inglés** para conceptos técnicos (`Producto`, `ItemCarrito`) — mantiene consistencia con TypeScript/Supabase
- **Sin comentarios** en el código; nombres que revelen intención
- **Sin default exports** excepto en componentes/páginas (consistente con el código actual)
- **Arrow functions** para componentes (consistente con el código actual)
- **Tipado explícito** en parámetros y retornos de funciones

---

## 9. Verificación

Después de la refactorización, verificar:

1. `npm run build` — compilación sin errores
2. `npm run lint` — sin violaciones de ESLint
3. Funcionalidad equivalente:
   - Navegación entre todas las páginas
   - Login/Registro
   - CRUD de productos (admin)
   - Carrito de compras (agregar, quitar, cambiar cantidad, checkout)
   - Favoritos (agregar, quitar, listar)
   - Reportes financieros
   - Gestión de usuarios
   - Compra (admin)
   - Persistencia en Supabase
