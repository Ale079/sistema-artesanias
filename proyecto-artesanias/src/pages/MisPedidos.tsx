import type { Venta } from '../types/domain';
import { Package, ShoppingBag, RefreshCcw, CreditCard, Banknote } from 'lucide-react';
import { useAdmin } from '../application/AdminContext';
import { useCart } from '../application/CartContext';

interface MisPedidosProps {
  onGoToCarrito: () => void;
  onGoToCatalog: () => void;
}

function MisPedidos({ onGoToCarrito, onGoToCatalog }: MisPedidosProps) {
  const { ventas } = useAdmin();
  const { reordenar } = useCart();

  const volverAComprar = (venta: Venta) => {
    reordenar(venta);
    onGoToCarrito();
  };

  if (ventas.length === 0) {
    return (
      <div className="max-w-lg mx-auto text-center py-24 animate-in fade-in duration-500">
        <div className="bg-stone-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
          <Package size={40} className="text-stone-300" />
        </div>
        <h2 className="text-2xl font-bold text-stone-800 mb-2">Aún no tienes pedidos</h2>
        <p className="text-stone-400 mb-8">Cuando realices una compra, aparecerá aquí tu historial.</p>
        <button
          onClick={onGoToCatalog}
          className="flex items-center gap-2 bg-orange-600 text-white px-8 py-4 rounded-2xl font-bold mx-auto hover:bg-orange-700 transition-all shadow-lg shadow-orange-100"
        >
          <ShoppingBag size={20} /> Ver catálogo
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-stone-800 font-serif">Mis Pedidos</h1>
        <p className="text-stone-400 text-sm mt-1">{ventas.length} pedido{ventas.length !== 1 ? 's' : ''} realizado{ventas.length !== 1 ? 's' : ''}</p>
      </header>

      <div className="space-y-4">
        {[...ventas].reverse().map(venta => (
          <div key={venta.id} className="bg-white rounded-3xl border border-stone-100 shadow-sm overflow-hidden">
            {/* Encabezado del pedido */}
            <div className="flex flex-wrap justify-between items-center gap-3 p-5 border-b border-stone-50">
              <div>
                <p className="font-mono text-[10px] text-stone-400">{venta.id}</p>
                <p className="text-sm font-bold text-stone-700">{venta.fecha}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-[10px] bg-stone-100 px-3 py-1 rounded-full font-black uppercase text-stone-500">
                  {venta.metodoPago.startsWith('Tarjeta') ? <CreditCard size={12} /> : <Banknote size={12} />}
                  {venta.metodoPago}
                </span>
                <span className="text-lg font-black text-stone-900">${venta.total.toLocaleString()}</span>
              </div>
            </div>

            {/* Productos */}
            <div className="p-5 space-y-1.5">
              {venta.productos.map((prod, idx) => (
                <div key={idx} className="flex justify-between text-sm text-stone-500">
                  <span>{prod.cantidad}x {prod.nombre}</span>
                  <span className="text-stone-700 font-medium">${prod.subtotal.toLocaleString()}</span>
                </div>
              ))}
            </div>

            {/* Acción */}
            <div className="px-5 pb-5">
              <button
                onClick={() => volverAComprar(venta)}
                className="flex items-center gap-2 text-sm font-bold text-orange-600 hover:text-orange-700 transition-colors"
              >
                <RefreshCcw size={16} /> Volver a comprar
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-2">
        <button
          onClick={onGoToCatalog}
          className="flex items-center gap-2 text-sm text-stone-400 hover:text-orange-600 transition-colors font-medium"
        >
          <ShoppingBag size={16} /> Seguir comprando
        </button>
      </div>
    </div>
  );
}

export default MisPedidos;
