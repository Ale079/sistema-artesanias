import { Heart, ShoppingCart } from 'lucide-react';
import type { Producto } from '../types/domain';
import { estaAgotado, esStockBajo, etiquetaStock } from '../domain/stock';
import ImagenProducto from './ImagenProducto';

interface Props {
  producto: Producto;
  enCarrito: number;
  esFavorito: boolean;
  onSeleccionar: (producto: Producto) => void;
  onToggleFavorito: (productoId: number) => void;
  onAgregarAlCarrito: (producto: Producto) => void;
}

function ProductCard({ producto, enCarrito, esFavorito, onSeleccionar, onToggleFavorito, onAgregarAlCarrito }: Props) {
  const agotado = estaAgotado(producto) || enCarrito >= producto.stock;

  return (
    <div
      onClick={() => onSeleccionar(producto)}
      className="bg-white rounded-3xl border border-stone-100 shadow-sm hover:shadow-xl transition-all overflow-hidden group cursor-pointer"
    >
      <div className="bg-stone-100 h-40 md:h-48 flex items-center justify-center group-hover:bg-orange-50 transition-colors overflow-hidden relative">
        <ImagenProducto
          src={producto.imagenes?.[0]}
          alt={producto.nombre}
          iconClassName="text-stone-300 group-hover:text-orange-300 transition-colors"
        />
        {estaAgotado(producto) && (
          <div className="absolute inset-0 bg-stone-900/50 flex items-center justify-center">
            <span className="bg-white text-stone-800 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest">Agotado</span>
          </div>
        )}
        <button
          onClick={e => { e.stopPropagation(); onToggleFavorito(producto.id); }}
          className={`absolute top-2 right-2 p-1.5 rounded-full bg-white/90 shadow-sm hover:scale-110 transition-all ${esFavorito ? 'text-red-500' : 'text-stone-300 hover:text-red-400'}`}
          title={esFavorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}
          aria-label={esFavorito ? 'Quitar de favoritos' : 'Guardar en favoritos'}
        >
          <Heart size={16} fill={esFavorito ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="p-5">
        <span className="text-[10px] bg-orange-50 text-orange-600 px-3 py-1 rounded-full font-black uppercase tracking-widest">
          {producto.categoria}
        </span>
        <h3 className="font-bold text-stone-800 text-base md:text-lg mt-3 mb-1 leading-snug">{producto.nombre}</h3>
        <p className={`text-xs mb-4 ${esStockBajo(producto) ? 'text-red-500 font-bold' : 'text-stone-400'}`}>
          {etiquetaStock(producto)}
        </p>
        <div className="flex justify-between items-center gap-2">
          <span className="text-xl md:text-2xl font-black text-stone-900">${producto.precio.toLocaleString()}</span>
          <button
            onClick={e => { e.stopPropagation(); onAgregarAlCarrito(producto); }}
            disabled={agotado}
            className="flex items-center gap-1.5 bg-stone-800 text-white px-3 md:px-4 py-2.5 rounded-xl font-bold text-xs md:text-sm hover:bg-orange-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm whitespace-nowrap"
          >
            <ShoppingCart size={14} />
            {agotado ? 'Agotado' : enCarrito > 0 ? `Agregar (${enCarrito})` : 'Agregar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;
