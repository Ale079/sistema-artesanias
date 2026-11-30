import { supabase } from '../../supabaseClient';
import type { Venta, ItemCarrito } from '../../types/domain';

const TABLA_VENTAS = 'ventas';
const TABLA_ITEMS = 'venta_items';

type Fila = Record<string, unknown>;

// Convierte una fila de `ventas` (con sus `venta_items`) en el modelo de dominio.
// También sirve para la respuesta JSON de crear_venta y de la función confirmar-pago.
export function mapVenta(r: Fila): Venta {
  const items = (r.venta_items as Fila[]) ?? [];
  const fecha = new Date(r.fecha as string);
  return {
    id: (r.folio as string) ?? (r.id as string),
    fecha: fecha.toLocaleString(),
    fechaISO: fecha.toISOString(),
    total: Number(r.total),
    metodoPago: (r.metodo_pago as string) ?? 'Tarjeta',
    username: (r.user_id as string) ?? undefined,
    productos: items.map(it => ({
      nombre: it.nombre as string,
      cantidad: it.cantidad as number,
      subtotal: Number(it.subtotal),
    })),
  };
}

// RLS filtra: el cliente ve las suyas; el admin, todas.
export async function fetchVentas(): Promise<Venta[]> {
  const { data, error } = await supabase
    .from(TABLA_VENTAS)
    .select(`*, ${TABLA_ITEMS}(*)`)
    .order('fecha', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(mapVenta);
}

// Una sola llamada transaccional: el servidor toma el precio de la base de
// datos, valida el stock y lo descuenta. El cliente solo manda id y cantidad.
export async function crearVenta(carrito: ItemCarrito[]): Promise<Venta> {
  const items = carrito.map(i => ({ producto_id: i.id, cantidad: i.cantidadSeleccionada }));
  const { data, error } = await supabase.rpc('crear_venta', { p_items: items });
  if (error) throw error;
  return mapVenta(data as Fila);
}
