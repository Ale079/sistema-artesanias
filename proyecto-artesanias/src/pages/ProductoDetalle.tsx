import { useState } from 'react';
import { X, Heart, ShoppingCart, ChevronLeft, ChevronRight, Plus, Minus } from 'lucide-react';
import type { Producto } from '../types/domain';
import { estaAgotado, esStockBajo, etiquetaStock } from '../domain/stock';
import { useCart } from '../application/CartContext';
import { useCatalog } from '../application/CatalogContext';
import ImagenProducto from '../components/ImagenProducto';
import Portal from '../components/Portal';

interface Props {
  producto: Producto;
  onClose: () => void;
  onNeedLogin: () => void;
}

function ProductoDetalle({ producto, onClose, onNeedLogin }: Props) {
  const { agregarAlCarrito, cantidadEnCarrito } = useCart();
  const { esFavorito: esFav, toggleFavorito } = useCatalog();

  const imagenes = producto.imagenes ?? [];
  const [imagenActiva, setImagenActiva] = useState(0);
  const [cantidad, setCantidad] = useState(1);

  const esFavorito = esFav(producto.id);
  const enCarrito = cantidadEnCarrito(producto.id);
  const disponible = producto.stock - enCarrito;
  const agotado = disponible <= 0;
  const cantidadClamp = Math.min(cantidad, Math.max(1, disponible));

  const agregar = () => {
    if (agotado) return;
    agregarAlCarrito(producto, cantidadClamp);
    setCantidad(1);
  };

  const manejarFavorito = async () => {
    const conSesion = await toggleFavorito(producto.id);
    if (!conSesion) onNeedLogin();
  };

  const anterior = () => setImagenActiva(i => (i - 1 + imagenes.length) % imagenes.length);
  const siguiente = () => setImagenActiva(i => (i + 1) % imagenes.length);

  return (
    <Portal>
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white w-full sm:max-w-2xl rounded-t-[2rem] sm:rounded-[2rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-300 max-h-[92vh] flex flex-col">

        {/* Botón cerrar */}
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-3 right-3 z-10 bg-white/90 p-2 rounded-full shadow-md hover:bg-stone-100 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="overflow-y-auto flex-1">

          {/* Imagen principal */}
          <div className="relative bg-stone-100 h-64 sm:h-80 flex items-center justify-center flex-shrink-0">
            <ImagenProducto src={imagenes[imagenActiva]} alt={producto.nombre} iconSize={72} />

            {estaAgotado(producto) && (
              <div className="absolute inset-0 bg-stone-900/50 flex items-center justify-center">
                <span className="bg-white text-stone-800 px-5 py-2 rounded-full text-sm font-black uppercase tracking-widest">Agotado</span>
              </div>
            )}

            {/* Botón favorito */}
            <button
              onClick={manejarFavorito}
              aria-label={esFavorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}
              className={`absolute top-3 left-3 p-2 rounded-full bg-white/90 shadow-md hover:scale-110 transition-all ${esFavorito ? 'text-red-500' : 'text-stone-400 hover:text-red-400'}`}
            >
              <Heart size={20} fill={esFavorito ? 'currentColor' : 'none'} />
            </button>

            {/* Flechas de navegación */}
            {imagenes.length > 1 && (
              <>
                <button
                  onClick={anterior}
                  aria-label="Imagen anterior"
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow-md hover:bg-white transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  onClick={siguiente}
                  aria-label="Imagen siguiente"
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow-md hover:bg-white transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
              </>
            )}

            {/* Indicadores de puntos */}
            {imagenes.length > 1 && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {imagenes.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setImagenActiva(i)}
                    className={`h-2 rounded-full transition-all ${i === imagenActiva ? 'bg-white w-5' : 'bg-white/50 w-2'}`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Miniaturas */}
          {imagenes.length > 1 && (
            <div className="flex gap-2 px-5 pt-4 overflow-x-auto pb-1 scrollbar-hide">
              {imagenes.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setImagenActiva(i)}
                  className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${i === imagenActiva ? 'border-orange-500 shadow-md opacity-100' : 'border-transparent opacity-50 hover:opacity-80'}`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Información */}
          <div className="p-5 sm:p-6 space-y-4 pb-8">
            <div>
              <span className="text-[10px] bg-orange-50 text-orange-600 px-3 py-1 rounded-full font-black uppercase tracking-widest">
                {producto.categoria}
              </span>
              <h2 className="text-2xl font-bold text-stone-800 mt-3 leading-snug">{producto.nombre}</h2>
            </div>

            {producto.descripcion && (
              <p className="text-stone-500 text-sm leading-relaxed border-t border-stone-100 pt-4">
                {producto.descripcion}
              </p>
            )}

            <div className="pt-2 border-t border-stone-100 space-y-4">
              <div>
                <p className="text-3xl font-black text-stone-900">${producto.precio.toLocaleString()}</p>
                <p className={`text-xs mt-1 font-medium ${estaAgotado(producto) ? 'text-red-500' : esStockBajo(producto) ? 'text-red-500 font-bold' : 'text-stone-400'}`}>
                  {etiquetaStock(producto)}
                  {enCarrito > 0 && ` · ${enCarrito} en tu carrito`}
                </p>
              </div>

              <div className="flex items-center gap-3">
                {!agotado && (
                  <div className="flex items-center gap-2 bg-stone-100 rounded-2xl p-1">
                    <button
                      onClick={() => setCantidad(c => Math.max(1, c - 1))}
                      disabled={cantidadClamp <= 1}
                      aria-label="Disminuir cantidad"
                      className="w-9 h-9 rounded-xl bg-white flex items-center justify-center hover:bg-stone-50 transition-colors disabled:opacity-40 shadow-sm"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="w-7 text-center font-bold text-stone-800">{cantidadClamp}</span>
                    <button
                      onClick={() => setCantidad(c => Math.min(disponible, c + 1))}
                      disabled={cantidadClamp >= disponible}
                      aria-label="Aumentar cantidad"
                      className="w-9 h-9 rounded-xl bg-white flex items-center justify-center hover:bg-stone-50 transition-colors disabled:opacity-40 shadow-sm"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                )}
                <button
                  onClick={agregar}
                  disabled={agotado}
                  className="flex-1 flex items-center justify-center gap-2 bg-stone-800 text-white px-5 py-3.5 rounded-2xl font-bold hover:bg-orange-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md whitespace-nowrap"
                >
                  <ShoppingCart size={18} />
                  {agotado ? 'Agotado' : `Agregar ${cantidadClamp > 1 ? `(${cantidadClamp})` : 'al carrito'}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    </Portal>
  );
}

export default ProductoDetalle;
