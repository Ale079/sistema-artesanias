import { useState, useRef, useCallback } from 'react';
import type { Gasto } from '../types/domain';
import { PlusCircle, Receipt, Trash2, ShoppingBag, Package, ChevronDown, Check } from 'lucide-react';
import { useAdmin } from '../application/AdminContext';
import { useCatalog } from '../application/CatalogContext';
import { useClickOutside } from '../application/useClickOutside';

const FORM_VACIO = {
  productoId: '',
  proveedor: '',
  cantidad: '',
  precioUnitario: ''
};

function Compras() {
  const { gastos, registrarCompra: onRegistrar, eliminarCompra: onEliminar } = useAdmin();
  const { productos } = useCatalog();

  const [form, setForm] = useState(FORM_VACIO);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const productoSeleccionado = productos.find(p => p.id === Number(form.productoId));

  useClickOutside(dropdownRef, useCallback(() => setDropdownOpen(false), []));

  const total =
    form.cantidad && form.precioUnitario
      ? Number(form.cantidad) * Number(form.precioUnitario)
      : 0;

  const registrarCompra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoSeleccionado || !form.cantidad || !form.precioUnitario) return;

    const cantidad = Number(form.cantidad);
    if (cantidad <= 0) return;

    // Registra el gasto y suma el stock al inventario (en Supabase)
    await onRegistrar({
      descripcion: productoSeleccionado.nombre,
      categoria: productoSeleccionado.categoria,
      monto: total,
      proveedor: form.proveedor.trim() || undefined,
      cantidad,
      precioUnitario: Number(form.precioUnitario),
      productoId: productoSeleccionado.id
    });
    setForm(FORM_VACIO);
  };

  const eliminarCompra = async (gasto: Gasto) => {
    if (!window.confirm('¿Eliminar esta compra? Se restará el stock que había ingresado.')) return;
    await onEliminar(gasto);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-in fade-in duration-700">

      {/* FORMULARIO */}
      <div className="md:col-span-1">
        <div className="bg-white p-6 rounded-3xl border border-stone-100 shadow-xl">
          <div className="flex items-center gap-2 mb-6 text-orange-700">
            <PlusCircle size={20} />
            <h2 className="font-bold uppercase tracking-tighter">Registrar Compra</h2>
          </div>

          {productos.length === 0 ? (
            <div className="text-center py-8">
              <Package size={32} className="mx-auto mb-3 text-stone-200" />
              <p className="text-stone-400 text-sm">
                No hay productos en el inventario. Crea primero un producto en <span className="font-bold text-stone-600">Inventario</span> para poder registrar compras.
              </p>
            </div>
          ) : (
            <form onSubmit={registrarCompra} className="space-y-4">

              <div>
                <label className="text-xs font-bold text-stone-500 uppercase">Producto</label>
                <div ref={dropdownRef} className="relative mt-1">
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(o => !o)}
                    className={`w-full flex items-center justify-between gap-2 p-3 bg-stone-50 rounded-xl text-left transition-all ${dropdownOpen ? 'ring-2 ring-orange-500' : 'hover:bg-stone-100'}`}
                  >
                    <span className={`truncate ${productoSeleccionado ? 'text-stone-800 font-medium' : 'text-stone-400'}`}>
                      {productoSeleccionado ? productoSeleccionado.nombre : 'Selecciona un producto…'}
                    </span>
                    <ChevronDown size={18} className={`flex-shrink-0 text-stone-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute z-20 top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-stone-100 p-1.5 max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
                      {productos.map(p => {
                        const seleccionado = p.id === productoSeleccionado?.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => { setForm({ ...form, productoId: String(p.id) }); setDropdownOpen(false); }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors ${seleccionado ? 'bg-orange-50 text-orange-700' : 'text-stone-700 hover:bg-stone-50'}`}
                          >
                            <span className="truncate text-sm font-medium">{p.nombre}</span>
                            {seleccionado
                              ? <Check size={16} className="flex-shrink-0 text-orange-600" />
                              : <span className="flex-shrink-0 text-[10px] text-stone-400 uppercase tracking-wide">{p.categoria}</span>
                            }
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                {productoSeleccionado && (
                  <span className="inline-block mt-2 bg-stone-100 px-3 py-1 rounded-full text-[10px] font-bold text-stone-500 uppercase">
                    {productoSeleccionado.categoria}
                  </span>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-stone-500 uppercase">Artesano / Proveedor <span className="font-normal normal-case text-stone-400">(opcional)</span></label>
                <input
                  type="text"
                  placeholder="Nombre del artesano o proveedor"
                  className="w-full mt-1 p-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
                  value={form.proveedor}
                  onChange={e => setForm({ ...form, proveedor: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-stone-500 uppercase">Cantidad</label>
                  <input
                    required
                    type="number"
                    min="1"
                    placeholder="0"
                    className="w-full mt-1 p-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
                    value={form.cantidad}
                    onChange={e => setForm({ ...form, cantidad: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-stone-500 uppercase">Precio unit. ($)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    placeholder="0.00"
                    className="w-full mt-1 p-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
                    value={form.precioUnitario}
                    onChange={e => setForm({ ...form, precioUnitario: e.target.value })}
                  />
                </div>
              </div>

              {total > 0 && (
                <div className="bg-orange-50 border border-orange-100 rounded-xl px-4 py-3 flex justify-between items-center">
                  <span className="text-xs font-bold text-stone-500 uppercase">Total</span>
                  <span className="text-xl font-black text-orange-700">${total.toLocaleString()}</span>
                </div>
              )}

              <button type="submit" className="w-full bg-stone-800 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-stone-900 transition-all">
                Guardar Compra
              </button>
            </form>
          )}
        </div>
      </div>

      {/* BITÁCORA */}
      <div className="md:col-span-2 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Receipt className="text-stone-400" size={24} />
          <h2 className="text-2xl font-bold text-stone-800 font-serif">Bitácora de Reabastecimiento</h2>
        </div>

        <div className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[560px]">
              <thead className="bg-stone-50 text-stone-500 text-[10px] uppercase font-bold">
                <tr>
                  <th className="px-6 py-4">Producto</th>
                  <th className="px-6 py-4">Categoría</th>
                  <th className="px-6 py-4 text-center">Cant.</th>
                  <th className="px-6 py-4 text-right">P. Unit.</th>
                  <th className="px-6 py-4 text-right">Total</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-50">
                {gastos.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <ShoppingBag size={32} className="mx-auto mb-3 text-stone-200" />
                      <p className="text-stone-400 italic text-sm">No hay compras registradas</p>
                    </td>
                  </tr>
                ) : (
                  gastos.map(g => (
                    <tr key={g.id} className="hover:bg-stone-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-stone-800">{g.descripcion}</p>
                        {g.proveedor && <p className="text-[10px] text-stone-400 mt-0.5">{g.proveedor}</p>}
                        <p className="text-[10px] font-mono text-stone-300 mt-0.5">{g.fecha}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="bg-stone-100 px-2 py-1 rounded-full text-[10px] font-bold text-stone-500 uppercase">
                          {g.categoria}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-bold text-stone-700">
                        {g.cantidad ?? '—'}
                      </td>
                      <td className="px-6 py-4 text-right text-stone-500 text-sm">
                        {g.precioUnitario != null ? `$${g.precioUnitario.toLocaleString()}` : '—'}
                      </td>
                      <td className="px-6 py-4 text-right font-black text-red-500">
                        -${g.monto.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button onClick={() => eliminarCompra(g)} className="text-stone-300 hover:text-red-500 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Compras;
