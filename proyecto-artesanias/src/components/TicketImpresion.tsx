import type { Venta } from '../types/domain';

/** Ticket de 80mm que solo se muestra al imprimir. */
function TicketImpresion({ venta }: { venta: Venta }) {
  return (
    <div className="hidden print:block bg-white text-black font-mono">
      <div className="w-full p-3">
        <h1 className="text-center font-bold text-lg uppercase tracking-tighter">Artesanías Peninsulares</h1>
        <p className="text-center text-[10px]">Mérida, Yucatán, México</p>
        <p className="text-center text-[10px]">{venta.fecha}</p>
        <p className="text-center text-[10px] mb-4">Folio: {venta.id}</p>
        <hr className="border-dashed border-black my-2" />
        <div className="space-y-1">
          {venta.productos.map((prod, idx) => (
            <div key={idx} className="flex justify-between text-[11px]">
              <span>{prod.cantidad}x {prod.nombre}</span>
              <span>${prod.subtotal}</span>
            </div>
          ))}
        </div>
        <hr className="border-dashed border-black my-2" />
        <div className="flex justify-between font-bold text-sm">
          <span>TOTAL:</span>
          <span>${venta.total}</span>
        </div>
        <p className="text-[10px] mt-2 italic">Pago en {venta.metodoPago}</p>
        <p className="text-center mt-12 text-[10px] uppercase border-t border-black pt-4">
          ¡Gracias por apoyar el arte local!
        </p>
      </div>
    </div>
  );
}

export default TicketImpresion;
