import { useEffect, useState, type ReactNode } from 'react';
import type { Venta, Gasto, Usuario, ItemCarrito, DatosCompra, Rol } from '../types/domain';
import * as ventasRepo from '../infrastructure/repositories/sales';
import * as comprasRepo from '../infrastructure/repositories/purchases';
import * as usuariosRepo from '../infrastructure/repositories/users';
import { useAuth } from './AuthContext';
import { useCatalog } from './CatalogContext';
import { AdminContext } from './AdminContext';

export function AdminProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth();
  const { recargarProductos } = useCatalog();

  // Los datos se derivan a vacío sin sesión; no hace falta resetearlos en el efecto
  const [ventasState, setVentas] = useState<Venta[]>([]);
  const [gastosState, setGastos] = useState<Gasto[]>([]);
  const [perfilesState, setPerfiles] = useState<Usuario[]>([]);

  const ventas = currentUser ? ventasState : [];
  const gastos = currentUser?.rol === 'Admin' ? gastosState : [];
  const perfiles = currentUser?.rol === 'Admin' ? perfilesState : [];

  const recargarVentas = () => ventasRepo.fetchVentas().then(setVentas).catch(console.error);
  const recargarGastos = () => comprasRepo.fetchCompras().then(setGastos).catch(console.error);
  const recargarPerfiles = () => usuariosRepo.fetchPerfiles().then(setPerfiles).catch(console.error);

  useEffect(() => {
    if (!currentUser) return;
    recargarVentas();
    if (currentUser.rol === 'Admin') {
      recargarGastos();
      recargarPerfiles();
    }
  }, [currentUser]);

  const registrarVenta = async (items: ItemCarrito[]): Promise<Venta> => {
    if (!currentUser) throw new Error('Sin sesión');
    // Precio, total y stock se resuelven en el servidor (función crear_venta).
    const venta = await ventasRepo.crearVenta(items);
    await recargarProductos();
    recargarVentas();
    return venta;
  };

  // Tras un pago confirmado por la pasarela, la venta ya existe en el servidor:
  // solo hay que refrescar el estado local.
  const ventaConfirmada = async () => {
    await recargarProductos();
    recargarVentas();
  };

  const registrarCompra = async (datos: DatosCompra) => {
    // La función SQL registra el egreso y suma el stock en una sola transacción.
    await comprasRepo.crearCompra(datos);
    await recargarProductos();
    recargarGastos();
  };

  const eliminarCompra = async (gasto: Gasto) => {
    await comprasRepo.eliminarCompra(gasto.id);
    await recargarProductos();
    recargarGastos();
  };

  const cambiarRol = async (userId: string, rol: Rol) => {
    await usuariosRepo.cambiarRol(userId, rol);
    recargarPerfiles();
  };

  return (
    <AdminContext.Provider
      value={{ ventas, gastos, perfiles, registrarVenta, ventaConfirmada, registrarCompra, eliminarCompra, cambiarRol }}
    >
      {children}
    </AdminContext.Provider>
  );
}
