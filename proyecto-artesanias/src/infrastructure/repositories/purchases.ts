import { supabase } from '../../supabaseClient';
import type { Gasto, DatosCompra } from '../../types/domain';

const TABLA = 'compras';

type Fila = Record<string, unknown>;

function mapGasto(r: Fila): Gasto {
  const fecha = new Date(r.fecha as string);
  return {
    id: r.id as string,
    fecha: fecha.toLocaleDateString(),
    fechaISO: fecha.toISOString(),
    descripcion: r.descripcion as string,
    monto: Number(r.monto),
    categoria: r.categoria as string,
    proveedor: (r.proveedor as string) ?? undefined,
    cantidad: (r.cantidad as number) ?? undefined,
    precioUnitario: r.precio_unitario != null ? Number(r.precio_unitario) : undefined,
    productoId: (r.producto_id as number) ?? undefined,
  };
}

// Solo admin, según RLS.
export async function fetchCompras(): Promise<Gasto[]> {
  const { data, error } = await supabase
    .from(TABLA)
    .select('*')
    .order('fecha', { ascending: false });
  if (error) throw error;
  return (data ?? []).map(mapGasto);
}

// Registra el egreso y suma el stock en la MISMA transacción (función SQL).
export async function crearCompra(datos: DatosCompra): Promise<Gasto> {
  const { data, error } = await supabase.rpc('registrar_compra', {
    p_producto_id: datos.productoId,
    p_cantidad: datos.cantidad,
    p_precio_unitario: datos.precioUnitario,
    p_proveedor: datos.proveedor ?? null,
  });
  if (error) throw error;
  return mapGasto(data as Fila);
}

// Elimina la compra y revierte el stock que había ingresado (misma transacción).
export async function eliminarCompra(id: string) {
  const { error } = await supabase.rpc('eliminar_compra', { p_compra_id: id });
  if (error) throw error;
}
