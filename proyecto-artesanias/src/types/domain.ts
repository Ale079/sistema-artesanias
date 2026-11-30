export interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
  stock: number;
  descripcion?: string;
  imagenes?: string[];
}

export interface ItemCarrito extends Producto {
  cantidadSeleccionada: number;
}

export interface Venta {
  id: string;
  fecha: string;
  /** Fecha en ISO 8601, para filtrar y ordenar (fecha es solo para mostrar). */
  fechaISO: string;
  total: number;
  metodoPago: string;
  productos: { nombre: string; cantidad: number; subtotal: number }[];
  username?: string;
}

export interface Gasto {
  id: string;
  fecha: string;
  fechaISO: string;
  descripcion: string;
  monto: number;
  categoria: string;
  proveedor?: string;
  cantidad?: number;
  precioUnitario?: number;
  productoId?: number;
}

export type Rol = 'Admin' | 'Cliente';

export interface Usuario {
  username: string;
  nombre: string;
  email?: string;
  rol: Rol;
}

// Tarjeta simulada del modo demo. Por seguridad NUNCA se guarda el número
// completo: solo los últimos 4 dígitos y la marca.
export interface Tarjeta {
  ultimos4: string;
  marca: string;
  nombre: string;
  vencimiento: string;
}

export type SortOption = 'relevancia' | 'precio-asc' | 'precio-desc' | 'nombre';

export type Page =
  | 'home'
  | 'inventario'
  | 'compras'
  | 'reportes'
  | 'usuarios'
  | 'ventas'
  | 'login'
  | 'favoritos'
  | 'pedidos';

export interface DatosCompra {
  descripcion: string;
  categoria: string;
  monto: number;
  proveedor?: string;
  cantidad: number;
  precioUnitario: number;
  productoId: number;
}
