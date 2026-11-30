import { useState } from 'react';
import { Package, Plus, Search, Trash2, Edit3, AlertCircle, X, Save, ImagePlus } from 'lucide-react';
import type { Producto } from '../types/domain';
import { CATEGORIAS, MAX_IMAGEN_SIZE_BYTES, UMBRAL_STOCK_BAJO_INVENTARIO } from '../types/constants';
import { useCatalog } from '../application/CatalogContext';
import { useToast } from '../application/ToastContext';
import { validarProducto } from '../domain/validacion';
import Portal from '../components/Portal';
import Dropdown from '../components/Dropdown';

const PROD_VACIO = {
  nombre: '',
  categoria: CATEGORIAS[0],
  precio: '',
  descripcion: '',
  imagenes: [] as string[]
};

function Inventario() {
  const { productos, crearProducto, actualizarProducto, eliminarProducto } = useCatalog();
  const { mostrarToast } = useToast();
  const [busqueda, setBusqueda] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nuevoProd, setNuevoProd] = useState(PROD_VACIO);

  const handleImagenesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    files.forEach(file => {
      if (file.size > MAX_IMAGEN_SIZE_BYTES) {
        alert(`"${file.name}" supera 2 MB y no se agregó`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () =>
        setNuevoProd(prev => ({ ...prev, imagenes: [...prev.imagenes, reader.result as string] }));
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const quitarImagen = (idx: number) =>
    setNuevoProd(prev => ({ ...prev, imagenes: prev.imagenes.filter((_, i) => i !== idx) }));

  const abrirEdicion = (producto: Producto) => {
    setEditandoId(producto.id);
    setNuevoProd({
      nombre: producto.nombre,
      categoria: producto.categoria,
      precio: String(producto.precio),
      descripcion: producto.descripcion ?? '',
      imagenes: producto.imagenes ?? []
    });
    setShowModal(true);
  };

  const cerrarModal = () => { setShowModal(false); setEditandoId(null); setNuevoProd(PROD_VACIO); };

  const darDeBaja = async (id: number) => {
    if (window.confirm('¿Estás seguro de dar de baja este producto?')) {
      await eliminarProducto(id);
    }
  };

  const guardarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    const errorValidacion = validarProducto({ nombre: nuevoProd.nombre, precio: nuevoProd.precio });
    if (errorValidacion) { mostrarToast(errorValidacion); return; }
    const base = {
      nombre: nuevoProd.nombre,
      categoria: nuevoProd.categoria,
      precio: Number(nuevoProd.precio),
      descripcion: nuevoProd.descripcion.trim() || undefined,
      imagenes: nuevoProd.imagenes.length > 0 ? nuevoProd.imagenes : undefined
    };
    // El stock no se edita aquí: entra por el módulo de Reabastecimiento
    if (editandoId !== null) {
      await actualizarProducto(editandoId, base);
    } else {
      await crearProducto(base);
    }
    cerrarModal();
  };

  const productosFiltrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
    p.categoria.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="relative min-h-screen animate-in fade-in duration-700">

      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-stone-800 font-serif">Inventario</h1>
          <p className="text-stone-500 text-sm">Registro de artesanías y control de stock</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-orange-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-orange-700 transition-all shadow-lg hover:shadow-orange-200 w-full md:w-auto justify-center"
        >
          <Plus size={20} /> Nuevo Producto
        </button>
      </header>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-stone-100 mb-6 flex items-center gap-3">
        <Search className="text-stone-400 flex-shrink-0" size={20} />
        <input
          type="text"
          placeholder="Buscar artesanía..."
          className="w-full outline-none text-stone-700 bg-transparent"
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[540px]">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-100">
                <th className="px-6 py-4 text-xs uppercase font-bold text-stone-500 italic">Producto</th>
                <th className="px-6 py-4 text-xs uppercase font-bold text-stone-500 italic">Categoría</th>
                <th className="px-6 py-4 text-xs uppercase font-bold text-stone-500 italic">Precio</th>
                <th className="px-6 py-4 text-xs uppercase font-bold text-stone-500 italic">Stock</th>
                <th className="px-6 py-4 text-xs uppercase font-bold text-stone-500 italic">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {productosFiltrados.map(producto => (
                <tr key={producto.id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {producto.imagenes?.[0]
                        ? <img src={producto.imagenes[0]} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                        : <div className="bg-orange-50 p-2 rounded-lg text-orange-600 flex-shrink-0"><Package size={18} /></div>
                      }
                      <div>
                        <span className="font-semibold text-stone-800">{producto.nombre}</span>
                        {producto.descripcion && (
                          <p className="text-xs text-stone-400 truncate max-w-[160px]">{producto.descripcion}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="bg-stone-100 px-3 py-1 rounded-full text-xs text-stone-600 font-medium">
                      {producto.categoria}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-stone-700 font-medium">${producto.precio}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className={`font-bold ${producto.stock < UMBRAL_STOCK_BAJO_INVENTARIO ? 'text-red-500' : 'text-stone-900'}`}>
                        {producto.stock}
                      </span>
                      {producto.stock < UMBRAL_STOCK_BAJO_INVENTARIO && <AlertCircle size={14} className="text-red-500" />}
                    </div>
                  </td>
                  <td className="px-6 py-4 flex gap-3 text-stone-400">
                    <button onClick={() => abrirEdicion(producto)} className="hover:text-orange-600 transition-colors"><Edit3 size={18} /></button>
                    <button onClick={() => darDeBaja(producto.id)} className="hover:text-red-600 transition-colors"><Trash2 size={18} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL */}
      {showModal && (
        <Portal>
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm animate-in fade-in duration-300" onClick={cerrarModal} />
          <div className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 max-h-[90vh] flex flex-col">

            <div className="bg-orange-600 p-6 text-white flex justify-between items-center flex-shrink-0">
              <div>
                <h2 className="text-xl font-bold">{editandoId !== null ? 'Editar Artesanía' : 'Registrar Artesanía'}</h2>
                <p className="text-orange-100 text-xs">{editandoId !== null ? 'Modifica los datos del producto' : 'Completa los datos para el inventario'}</p>
              </div>
              <button onClick={cerrarModal} className="hover:rotate-90 transition-transform"><X size={24} /></button>
            </div>

            <form onSubmit={guardarProducto} className="p-6 md:p-8 space-y-5 overflow-y-auto">

              {/* Fotos */}
              <div>
                <label className="block text-sm font-bold text-stone-700 mb-2">
                  Fotos del producto
                  {nuevoProd.imagenes.length > 0 && (
                    <span className="ml-2 text-[10px] font-normal text-stone-400">
                      — La primera es la imagen principal
                    </span>
                  )}
                </label>

                {nuevoProd.imagenes.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    {nuevoProd.imagenes.map((img, i) => (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden group">
                        <img src={img} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => quitarImagen(i)}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <X size={12} />
                        </button>
                        {i === 0 && (
                          <span className="absolute bottom-1 left-1 bg-orange-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wide">
                            Principal
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <label className="flex items-center justify-center gap-2 w-full py-4 border-2 border-dashed border-stone-200 rounded-xl cursor-pointer hover:border-orange-400 hover:bg-orange-50 transition-colors text-stone-400 text-sm">
                  <ImagePlus size={20} />
                  {nuevoProd.imagenes.length === 0 ? 'Agregar fotos' : 'Agregar más fotos'}
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleImagenesChange} />
                </label>
                <p className="text-[10px] text-stone-400 mt-1">Puedes subir varias a la vez · Máx. 2 MB por foto</p>
              </div>

              {/* Nombre */}
              <div>
                <label className="block text-sm font-bold text-stone-700 mb-2">Nombre de la pieza</label>
                <input
                  type="text"
                  placeholder="Ej. Jipi Japa de Bécal"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 outline-none focus:border-orange-500 transition-colors"
                  value={nuevoProd.nombre}
                  onChange={e => setNuevoProd({ ...nuevoProd, nombre: e.target.value })}
                />
              </div>

              {/* Descripción */}
              <div>
                <label className="block text-sm font-bold text-stone-700 mb-2">Descripción <span className="font-normal text-stone-400">(opcional)</span></label>
                <textarea
                  rows={3}
                  placeholder="Materiales, técnica artesanal, dimensiones, historia del producto..."
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 outline-none focus:border-orange-500 transition-colors resize-none text-sm"
                  value={nuevoProd.descripcion}
                  onChange={e => setNuevoProd({ ...nuevoProd, descripcion: e.target.value })}
                />
              </div>

              {/* Precio */}
              <div>
                <label className="block text-sm font-bold text-stone-700 mb-2">Precio de venta ($)</label>
                <input
                  type="number"
                  placeholder="0.00"
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 outline-none focus:border-orange-500 transition-colors"
                  value={nuevoProd.precio}
                  onChange={e => setNuevoProd({ ...nuevoProd, precio: e.target.value })}
                />
                {editandoId === null && (
                  <p className="text-[10px] text-stone-400 mt-1">El producto se crea con stock 0. Agrega unidades desde el módulo de Reabastecimiento.</p>
                )}
              </div>

              {/* Categoría */}
              <div>
                <label className="block text-sm font-bold text-stone-700 mb-2">Categoría</label>
                <Dropdown
                  ariaLabel="Categoría"
                  value={nuevoProd.categoria}
                  options={CATEGORIAS.map(cat => ({ value: cat, label: cat }))}
                  onChange={categoria => setNuevoProd({ ...nuevoProd, categoria })}
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button type="button" onClick={cerrarModal} className="flex-1 py-3 border-2 border-stone-100 text-stone-500 font-bold rounded-xl hover:bg-stone-50 transition-colors">
                  Cancelar
                </button>
                <button type="submit" className="flex-1 py-3 bg-stone-800 text-white font-bold rounded-xl hover:bg-stone-900 transition-shadow flex items-center justify-center gap-2 shadow-lg">
                  <Save size={18} /> {editandoId !== null ? 'Guardar Cambios' : 'Guardar Pieza'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}

export default Inventario;
