import { useEffect, useRef, useState } from 'react';
import type { Venta } from '../types/domain';
import { tarjetaParaGuardar } from '../domain/tarjeta';
import { PAGOS_STRIPE_ACTIVOS, crearCheckout, confirmarPago } from '../infrastructure/payments';
import { useAuth } from '../application/AuthContext';
import { useCart } from '../application/CartContext';
import { useAdmin } from '../application/AdminContext';
import ImagenProducto from '../components/ImagenProducto';
import TicketImpresion from '../components/TicketImpresion';
import Portal from '../components/Portal';
import {
  ShoppingCart,
  CreditCard,
  Trash2,
  CheckCircle,
  Printer,
  RefreshCcw,
  X,
  Plus,
  Minus,
  ShoppingBag,
  LogIn
} from 'lucide-react';

interface VentasProps {
  onNeedLogin: () => void;
  onGoToCatalog: () => void;
}

const FORM_TARJETA_VACIO = { numero: '', nombre: '', vencimiento: '', cvv: '' };

function Ventas({ onNeedLogin, onGoToCatalog }: VentasProps) {
  const { currentUser } = useAuth();
  const {
    carrito, cambiarCantidadCarrito, eliminarDelCarrito, vaciarCarrito,
    totalCarrito, totalItemsCarrito,
    tarjeta, guardarTarjeta: onGuardarTarjeta, eliminarTarjeta,
  } = useCart();
  const { registrarVenta, ventaConfirmada } = useAdmin();

  const [showSuccess, setShowSuccess] = useState(false);
  const [ultimaVenta, setUltimaVenta] = useState<Venta | null>(null);
  const [editandoTarjeta, setEditandoTarjeta] = useState(false);
  const [cardForm, setCardForm] = useState(FORM_TARJETA_VACIO);
  const [procesando, setProcesando] = useState(false);

  // Al volver de Stripe (?pago=exito&session_id=...) se verifica el pago en el
  // servidor y se registra la venta. El servidor es idempotente: recargar no duplica.
  const confirmacionIniciada = useRef(false);
  useEffect(() => {
    if (!currentUser || confirmacionIniciada.current) return;
    const params = new URLSearchParams(window.location.search);
    const resultado = params.get('pago');
    if (!resultado) return;
    confirmacionIniciada.current = true;
    const sessionId = params.get('session_id');
    window.history.replaceState({}, '', window.location.pathname);

    if (resultado === 'cancelado') {
      alert('El pago fue cancelado. Tu carrito sigue intacto.');
      return;
    }
    if (resultado !== 'exito' || !sessionId) return;

    setProcesando(true);
    confirmarPago(sessionId)
      .then(async venta => {
        setUltimaVenta(venta);
        vaciarCarrito();
        setShowSuccess(true);
        await ventaConfirmada();
      })
      .catch(e => alert(e.message))
      .finally(() => setProcesando(false));
  }, [currentUser, vaciarCarrito, ventaConfirmada]);

  const guardarTarjeta = (e: React.FormEvent) => {
    e.preventDefault();
    const nueva = tarjetaParaGuardar(cardForm);
    if (!nueva) return;
    // Solo se persisten los últimos 4 dígitos y la marca; el número completo no sale del formulario.
    onGuardarTarjeta(nueva).catch(console.error);
    setCardForm(FORM_TARJETA_VACIO);
    setEditandoTarjeta(false);
  };

  const procesarVenta = async () => {
    if (!currentUser) { onNeedLogin(); return; }
    if (carrito.length === 0 || procesando) return;

    setProcesando(true);
    try {
      if (PAGOS_STRIPE_ACTIVOS) {
        // Pago real (modo prueba): se redirige a Stripe; la venta se registra al volver.
        window.location.href = await crearCheckout(carrito);
        return;
      }
      const venta = await registrarVenta(carrito);
      setUltimaVenta(venta);
      vaciarCarrito();
      setShowSuccess(true);
    } catch (e) {
      console.error(e);
      alert(e instanceof Error && e.message ? e.message : 'No se pudo procesar el pedido. Intenta de nuevo.');
    } finally {
      setProcesando(false);
    }
  };

  // Carrito vacío
  if (carrito.length === 0 && !showSuccess) {
    return (
      <div className="max-w-lg mx-auto text-center py-24 animate-in fade-in duration-500">
        <div className="bg-stone-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
          <ShoppingCart size={40} className="text-stone-300" />
        </div>
        <h2 className="text-2xl font-bold text-stone-800 mb-2">Tu carrito está vacío</h2>
        <p className="text-stone-400 mb-8">Agrega artesanías desde el catálogo para comenzar.</p>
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
    <>
      <div className="max-w-3xl mx-auto animate-in fade-in duration-500 print:hidden">
        <header className="mb-8 flex justify-between items-start gap-4">
          <div>
            <h1 className="text-3xl font-bold text-stone-800 font-serif">Mi Carrito</h1>
            <p className="text-stone-400 text-sm mt-1">{totalItemsCarrito} producto(s) seleccionado(s)</p>
          </div>
          <button
            onClick={vaciarCarrito}
            className="flex items-center gap-1.5 text-xs font-bold text-stone-400 hover:text-red-500 transition-colors mt-1"
          >
            <Trash2 size={15} /> Vaciar
          </button>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">

          {/* Lista de productos en carrito */}
          <div className="md:col-span-3 space-y-4">
            {carrito.map(item => (
              <div key={item.id} className="bg-white p-4 rounded-2xl border border-stone-100 shadow-sm">
                {/* Fila superior: imagen + info + borrar */}
                <div className="flex gap-3 items-start mb-3">
                  <div className="bg-stone-100 w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <ImagenProducto src={item.imagenes?.[0]} alt={item.nombre} iconSize={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-stone-800 truncate text-sm">{item.nombre}</p>
                    <p className="text-[10px] text-stone-400 uppercase tracking-widest">{item.categoria}</p>
                    <p className="text-orange-600 font-black text-sm mt-0.5">${item.precio.toLocaleString()} c/u</p>
                  </div>
                  <button onClick={() => eliminarDelCarrito(item.id)} aria-label={`Eliminar ${item.nombre}`} className="text-stone-300 hover:text-red-500 transition-colors p-1 flex-shrink-0">
                    <Trash2 size={16} />
                  </button>
                </div>
                {/* Fila inferior: controles + subtotal */}
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => cambiarCantidadCarrito(item.id, -1)}
                      className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-6 text-center font-bold text-stone-800">{item.cantidadSeleccionada}</span>
                    <button
                      onClick={() => cambiarCantidadCarrito(item.id, 1)}
                      className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center hover:bg-stone-200 transition-colors"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <span className="font-black text-stone-900">${(item.precio * item.cantidadSeleccionada).toLocaleString()}</span>
                </div>
              </div>
            ))}

            <button
              onClick={onGoToCatalog}
              className="text-sm text-stone-400 hover:text-orange-600 transition-colors font-medium flex items-center gap-2 mt-2"
            >
              <ShoppingBag size={16} /> Seguir comprando
            </button>
          </div>

          {/* Resumen y pago */}
          <div className="md:col-span-2">
            <div className="bg-white p-6 rounded-3xl shadow-xl border border-stone-100 md:sticky md:top-24">
              <h3 className="font-bold uppercase tracking-wider text-sm text-stone-800 border-b pb-4 mb-4">
                Resumen
              </h3>

              <div className="space-y-2 text-sm mb-6">
                {carrito.map(item => (
                  <div key={item.id} className="flex justify-between text-stone-500">
                    <span>{item.cantidadSeleccionada}x {item.nombre.substring(0, 18)}{item.nombre.length > 18 ? '…' : ''}</span>
                    <span>${(item.precio * item.cantidadSeleccionada).toLocaleString()}</span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 mb-6">
                <div className="flex justify-between text-2xl font-black text-stone-900">
                  <span>Total</span>
                  <span>${totalCarrito.toLocaleString()}</span>
                </div>
              </div>

              {!currentUser ? (
                <div className="space-y-2">
                  <button
                    onClick={onNeedLogin}
                    className="w-full bg-orange-600 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-orange-700 transition-all shadow-lg shadow-orange-100"
                  >
                    <LogIn size={20} /> Inicia sesión para pagar
                  </button>
                  <p className="text-[10px] text-center text-stone-400">¿No tienes cuenta? Puedes crearla gratis.</p>
                </div>
              ) : PAGOS_STRIPE_ACTIVOS ? (
                <div className="space-y-3">
                  <button
                    onClick={procesarVenta}
                    disabled={procesando}
                    className="w-full bg-stone-800 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-900 transition-all shadow-lg disabled:opacity-60"
                  >
                    <CreditCard size={20} /> {procesando ? 'Redirigiendo a Stripe…' : 'Pagar con tarjeta'}
                  </button>
                  <p className="text-[10px] text-center text-stone-400">
                    🔒 Pago seguro con Stripe (modo prueba). Tarjeta de prueba: 4242 4242 4242 4242.
                  </p>
                </div>
              ) : tarjeta ? (
                <div className="space-y-3">
                  {/* Tarjeta guardada */}
                  <div className="relative bg-gradient-to-br from-stone-800 to-stone-700 text-white rounded-2xl p-4 shadow-lg overflow-hidden">
                    <div className="flex justify-between items-start">
                      <CreditCard size={26} className="text-orange-400" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-stone-300">{tarjeta.marca}</span>
                    </div>
                    <p className="font-mono text-lg tracking-[0.2em] mt-4">•••• {tarjeta.ultimos4}</p>
                    <div className="flex justify-between items-end mt-3 text-[11px]">
                      <span className="uppercase tracking-wide text-stone-300 truncate pr-2">{tarjeta.nombre}</span>
                      <span className="text-stone-300 flex-shrink-0">{tarjeta.vencimiento}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => { setCardForm(FORM_TARJETA_VACIO); setEditandoTarjeta(true); }}
                      className="text-xs font-bold text-stone-400 hover:text-orange-600 transition-colors"
                    >
                      Usar otra tarjeta
                    </button>
                    <button
                      type="button"
                      onClick={() => { if (window.confirm('¿Quitar esta tarjeta guardada?')) eliminarTarjeta(); }}
                      className="flex items-center gap-1 text-xs font-bold text-stone-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={13} /> Quitar tarjeta
                    </button>
                  </div>
                  <button
                    onClick={procesarVenta}
                    disabled={procesando}
                    className="w-full bg-stone-800 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-900 transition-all shadow-lg disabled:opacity-60"
                  >
                    <CheckCircle size={20} /> {procesando ? 'Procesando…' : 'Confirmar Pedido'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => { setCardForm(FORM_TARJETA_VACIO); setEditandoTarjeta(true); }}
                  className="w-full flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-dashed border-stone-200 text-stone-500 font-bold hover:border-orange-400 hover:bg-orange-50 hover:text-orange-600 transition-all"
                >
                  <CreditCard size={18} /> Agregar tarjeta de pago
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal: datos de la tarjeta */}
      {editandoTarjeta && (
        <Portal>
        <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4 print:hidden">
          <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setEditandoTarjeta(false)} />
          <div className="relative bg-white w-full sm:max-w-md rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-300">

            <div className="flex justify-between items-center p-6 border-b border-stone-100">
              <div className="flex items-center gap-2 text-stone-800">
                <CreditCard size={20} className="text-orange-600" />
                <h3 className="font-bold">{tarjeta ? 'Cambiar tarjeta' : 'Agregar tarjeta'}</h3>
              </div>
              <button onClick={() => setEditandoTarjeta(false)} aria-label="Cerrar" className="text-stone-400 hover:text-stone-700 transition-colors">
                <X size={22} />
              </button>
            </div>

            <form onSubmit={guardarTarjeta} className="p-6 space-y-3">
              <input
                required
                inputMode="numeric"
                placeholder="Número de tarjeta"
                maxLength={19}
                className="w-full p-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 font-mono tracking-wider"
                value={cardForm.numero}
                onChange={e => setCardForm({ ...cardForm, numero: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim() })}
              />
              <input
                required
                placeholder="Nombre en la tarjeta"
                className="w-full p-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 uppercase"
                value={cardForm.nombre}
                onChange={e => setCardForm({ ...cardForm, nombre: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  inputMode="numeric"
                  placeholder="MM/AA"
                  maxLength={5}
                  className="w-full p-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                  value={cardForm.vencimiento}
                  onChange={e => {
                    const d = e.target.value.replace(/\D/g, '').slice(0, 4);
                    setCardForm({ ...cardForm, vencimiento: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
                  }}
                />
                <input
                  required
                  inputMode="numeric"
                  placeholder="CVV"
                  maxLength={4}
                  className="w-full p-3 bg-stone-50 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                  value={cardForm.cvv}
                  onChange={e => setCardForm({ ...cardForm, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                />
              </div>
              <p className="text-[10px] text-stone-400">🔒 Pago simulado — no se realiza ningún cargo real.</p>
              <button type="submit" className="w-full bg-stone-800 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-900 transition-all shadow-lg mt-1">
                <CheckCircle size={20} /> Guardar tarjeta
              </button>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Modal de éxito */}
      {showSuccess && ultimaVenta && (
        <Portal>
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 print:hidden">
          <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-md" onClick={() => setShowSuccess(false)} />
          <div className="relative bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <button onClick={() => setShowSuccess(false)} className="absolute top-6 right-6 text-white/50 hover:text-white transition-colors z-10">
              <X size={24} />
            </button>
            <div className="bg-green-600 p-8 text-white text-center">
              <div className="bg-white/20 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle size={40} />
              </div>
              <h2 className="text-2xl font-bold">¡Pedido Confirmado!</h2>
              <p className="text-green-100 text-xs uppercase tracking-widest mt-1">Transacción finalizada</p>
            </div>
            <div className="p-6 bg-stone-50">
              <div className="bg-white p-5 shadow-sm border-dashed border-2 border-stone-200 font-mono text-[10px] text-stone-600">
                <p className="text-center font-bold text-stone-900 text-xs uppercase">Artesanías Peninsulares</p>
                <p className="text-center mb-4">{ultimaVenta.fecha}</p>
                <div className="border-t border-dashed border-stone-200 my-2 pt-2 space-y-1">
                  {ultimaVenta.productos.map((prod, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{prod.cantidad}x {prod.nombre.substring(0, 14)}…</span>
                      <span>${prod.subtotal.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-dashed border-stone-200 mt-2 pt-2 font-bold text-stone-900 flex justify-between">
                  <span>TOTAL:</span>
                  <span>${ultimaVenta.total.toLocaleString()}</span>
                </div>
                <p className="mt-1 italic">Pago en {ultimaVenta.metodoPago}</p>
              </div>
            </div>
            <div className="p-6 pt-0 flex flex-col gap-2">
              <button onClick={() => window.print()} className="w-full bg-stone-800 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-900 shadow-md">
                <Printer size={18} /> Imprimir Recibo
              </button>
              <button onClick={() => { setShowSuccess(false); onGoToCatalog(); }} className="w-full bg-white border-2 border-stone-100 text-stone-600 py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-stone-50">
                <RefreshCcw size={18} /> Seguir comprando
              </button>
            </div>
          </div>
        </div>
        </Portal>
      )}

      {/* Ticket para impresora */}
      {ultimaVenta && <TicketImpresion venta={ultimaVenta} />}
    </>
  );
}

export default Ventas;
