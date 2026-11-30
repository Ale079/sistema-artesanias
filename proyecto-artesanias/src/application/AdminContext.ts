import { createContext, useContext } from 'react';
import type { Venta, Gasto, Usuario, ItemCarrito, DatosCompra, Rol } from '../types/domain';

// Datos de negocio: las ventas las ve cualquier usuario con sesión (RLS filtra
// las suyas); compras y perfiles son exclusivos del admin.
export interface AdminContextValue {
  ventas: Venta[];
  gastos: Gasto[];
  perfiles: Usuario[];
  registrarVenta: (items: ItemCarrito[]) => Promise<Venta>;
  ventaConfirmada: () => Promise<void>;
  registrarCompra: (datos: DatosCompra) => Promise<void>;
  eliminarCompra: (gasto: Gasto) => Promise<void>;
  cambiarRol: (userId: string, rol: Rol) => Promise<void>;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin debe usarse dentro de <AdminProvider>');
  return ctx;
}
