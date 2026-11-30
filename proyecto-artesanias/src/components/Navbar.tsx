import { useState } from 'react';
import { ShoppingCart, Menu, X, Heart } from 'lucide-react';
import type { Page } from '../types/domain';
import { useAuth } from '../application/AuthContext';
import { useCart } from '../application/CartContext';
import { useCatalog } from '../application/CatalogContext';

interface Props {
  page: Page;
  onNavigate: (page: Page) => void;
}

const LINKS_ADMIN: { page: Page; label: string }[] = [
  { page: 'home', label: 'Inicio' },
  { page: 'inventario', label: 'Inventario' },
  { page: 'compras', label: 'Reabastecimiento' },
  { page: 'reportes', label: 'Reportes' },
  { page: 'usuarios', label: 'Personal' },
];

function Navbar({ page, onNavigate }: Props) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentUser, cerrarSesion } = useAuth();
  const { totalItemsCarrito } = useCart();
  const { favoritosDelUsuario } = useCatalog();

  const esAdmin = currentUser?.rol === 'Admin';

  const goTo = (p: Page) => { onNavigate(p); setMobileMenuOpen(false); };

  const logout = async () => {
    await cerrarSesion();
    goTo('home');
  };

  const links: { page: Page; label: string }[] = esAdmin
    ? LINKS_ADMIN
    : [
        { page: 'home', label: 'Catálogo' },
        ...(currentUser ? [{ page: 'pedidos' as Page, label: 'Mis pedidos' }] : []),
      ];

  const navLinkClass = (p: Page) =>
    `transition-colors ${page === p ? 'text-orange-600' : 'hover:text-orange-600'}`;

  const mobileNavLinkClass = (p: Page) =>
    `w-full text-left px-4 py-3 rounded-xl font-bold transition-colors ${page === p ? 'bg-orange-50 text-orange-600' : 'text-stone-700 hover:bg-stone-50'}`;

  const botonFavoritos = (
    <button
      onClick={() => goTo('favoritos')}
      className={`relative p-2 rounded-xl transition-colors ${page === 'favoritos' ? 'text-red-500 bg-red-50' : 'text-stone-600 hover:text-red-400 hover:bg-red-50'}`}
      title="Mis favoritos"
      aria-label="Mis favoritos"
    >
      <Heart size={22} fill={page === 'favoritos' ? 'currentColor' : 'none'} />
      {favoritosDelUsuario.length > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center font-black">
          {favoritosDelUsuario.length}
        </span>
      )}
    </button>
  );

  const botonCarrito = (
    <button
      onClick={() => goTo('ventas')}
      className={`relative p-2 rounded-xl transition-colors ${page === 'ventas' ? 'text-orange-600 bg-orange-50' : 'text-stone-600 hover:text-orange-600 hover:bg-orange-50'}`}
      aria-label="Carrito de compras"
    >
      <ShoppingCart size={22} />
      {totalItemsCarrito > 0 && (
        <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] rounded-full w-5 h-5 flex items-center justify-center font-black">
          {totalItemsCarrito}
        </span>
      )}
    </button>
  );

  return (
    <nav className="flex justify-between items-center px-4 md:px-8 py-4 md:py-5 bg-white shadow-sm border-b border-stone-200 sticky top-0 z-50 print:hidden">

      {/* Logo */}
      <div
        className="text-xl md:text-2xl font-black text-orange-700 tracking-tighter cursor-pointer flex-shrink-0"
        onClick={() => goTo('home')}
      >
        ARTESANÍAS <span className="text-stone-500 font-light italic">Peninsulares</span>
      </div>

      {/* Desktop nav */}
      <div className="hidden md:flex gap-6 font-medium items-center">
        {links.map(l => (
          <button key={l.page} onClick={() => goTo(l.page)} className={navLinkClass(l.page)}>
            {l.label}
          </button>
        ))}

        {!esAdmin && currentUser && botonFavoritos}
        {!esAdmin && botonCarrito}

        {currentUser ? (
          <div className="flex items-center gap-3 bg-stone-100 pl-4 pr-2 py-1 rounded-full border border-stone-200">
            <span className="text-xs font-bold text-stone-600 uppercase tracking-tighter">
              {currentUser.nombre}
            </span>
            <button onClick={logout} className="bg-white text-stone-600 px-3 py-1 rounded-full text-xs font-black shadow-sm hover:text-red-600 transition-colors">
              SALIR
            </button>
          </div>
        ) : (
          <button onClick={() => goTo('login')} className="bg-orange-600 text-white px-5 py-2 rounded-full hover:bg-orange-700 transition-shadow text-sm font-bold">
            Acceso
          </button>
        )}
      </div>

      {/* Mobile: icons + hamburger */}
      <div className="flex md:hidden items-center gap-1">
        {!esAdmin && (
          <>
            {currentUser && botonFavoritos}
            {botonCarrito}
          </>
        )}
        <button
          onClick={() => setMobileMenuOpen(prev => !prev)}
          className="p-2 rounded-xl text-stone-600 hover:bg-stone-100 transition-colors"
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-white border-t border-stone-100 shadow-xl z-50 animate-in slide-in-from-top-1 duration-150">
          <div className="p-3 space-y-1">
            {links.map(l => (
              <button key={l.page} onClick={() => goTo(l.page)} className={mobileNavLinkClass(l.page)}>
                {l.label}
              </button>
            ))}

            <div className="border-t border-stone-100 pt-3 mt-1">
              {currentUser ? (
                <div className="flex justify-between items-center px-4 py-2">
                  <p className="font-bold text-stone-800 text-sm">{currentUser.nombre}</p>
                  <button
                    onClick={logout}
                    className="text-red-500 font-black text-sm hover:text-red-700 transition-colors"
                  >
                    Salir
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => goTo('login')}
                  className="w-full bg-orange-600 text-white py-3 rounded-xl font-bold text-sm hover:bg-orange-700 transition-colors"
                >
                  Acceso / Crear cuenta
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
