import { useState } from 'react';
import { Package } from 'lucide-react';
import calendarioMayaLogo from './assets/calendario-maya-logo.png';
import type { Page, Producto } from './types/domain';
import { PAGINAS_ADMIN } from './types/constants';
import { ToastProvider } from './application/ToastProvider';
import { AuthProvider } from './application/AuthProvider';
import { CatalogProvider } from './application/CatalogProvider';
import { CartProvider } from './application/CartProvider';
import { AdminProvider } from './application/AdminProvider';
import { useAuth } from './application/AuthContext';
import { useCatalog } from './application/CatalogContext';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import Home from './pages/Home';
import AdminHome from './pages/AdminHome';
import Login from './pages/Login';
import Favoritos from './pages/Favoritos';
import MisPedidos from './pages/MisPedidos';
import Ventas from './pages/Ventas';
import Inventario from './pages/Inventario';
import Compras from './pages/Compras';
import Reportes from './pages/Reportes';
import Usuarios from './pages/Usuarios';
import ProductoDetalle from './pages/ProductoDetalle';

// Pantalla de carga mientras se comprueba la sesión
function PantallaCarga() {
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mx-auto mb-4" />
        <p className="text-stone-400 font-bold text-sm">Cargando…</p>
      </div>
    </div>
  );
}

function SinPermisos({ onVolver }: { onVolver: () => void }) {
  return (
    <div className="text-center mt-16 p-8 md:p-12 bg-white rounded-3xl border border-stone-100 shadow-sm max-w-lg mx-auto">
      <Package size={40} className="mx-auto text-stone-200 mb-4" />
      <h2 className="text-xl md:text-2xl font-bold text-stone-800">Sin permisos</h2>
      <p className="text-stone-500 mt-2 mb-6 text-sm">Esta sección es exclusiva para administradores.</p>
      <button onClick={onVolver} className="bg-orange-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-orange-100">
        Volver al catálogo
      </button>
    </div>
  );
}

function AppShell() {
  const { currentUser, authReady } = useAuth();
  const { productos } = useCatalog();

  // Al volver de la pasarela de pagos (?pago=...) se abre directamente el carrito.
  const [page, setPage] = useState<Page>(() =>
    new URLSearchParams(window.location.search).has('pago') ? 'ventas' : 'home'
  );
  const [returnToPage, setReturnToPage] = useState<Page>('home');
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);

  if (!authReady) return <PantallaCarga />;

  // El pago de la app móvil se hace en el navegador del teléfono; aquí solo se avisa que regrese a la app.
  const parametros = new URLSearchParams(window.location.search);
  if (parametros.get('pago') === 'movil') {
    const cancelado = parametros.get('estado') === 'cancelado';
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="text-center p-8 bg-white rounded-3xl border border-stone-100 shadow-sm max-w-md">
          <img src={calendarioMayaLogo} alt="" className="w-16 h-16 mx-auto mb-4 object-contain" />
          <h1 className="text-xl font-bold text-stone-800">
            {cancelado ? 'Pago cancelado' : '¡Pago recibido!'}
          </h1>
          <p className="text-stone-500 mt-2 text-sm">
            {cancelado
              ? 'No se realizó ningún cargo. Regresa a la app Artesanías Peninsulares para intentarlo de nuevo.'
              : 'Regresa a la app Artesanías Peninsulares: ahí se confirmará tu pedido.'}
          </p>
        </div>
      </div>
    );
  }

  const esAdmin = currentUser?.rol === 'Admin';

  const needLogin = (volverA: Page) => { setReturnToPage(volverA); setPage('login'); };
  const alIniciarSesion = () => { setPage(returnToPage); setReturnToPage('home'); };

  return (
    <div className="min-h-screen bg-stone-50 font-sans text-stone-900 flex flex-col">
      <img
        src={calendarioMayaLogo}
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none fixed top-0 right-0 h-screen w-auto object-contain object-right opacity-10 translate-x-1/2 z-0 print:hidden"
      />
      <Navbar page={page} onNavigate={setPage} />

      <main className={`relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 md:px-8 ${page === 'login' ? 'flex items-center justify-center py-6' : 'py-6 md:py-8'}`}>

        {page === 'home' && (
          esAdmin
            ? <AdminHome onNavigate={setPage} />
            : <Home onSeleccionar={setProductoSeleccionado} onNeedLogin={() => needLogin('favoritos')} />
        )}

        {page === 'login' && <Login onLoggedIn={alIniciarSesion} />}

        {page === 'favoritos' && currentUser && (
          <Favoritos onSeleccionar={setProductoSeleccionado} onGoToCatalog={() => setPage('home')} />
        )}

        {page === 'pedidos' && currentUser && (
          <MisPedidos onGoToCarrito={() => setPage('ventas')} onGoToCatalog={() => setPage('home')} />
        )}

        {page === 'ventas' && (
          <Ventas onNeedLogin={() => needLogin('ventas')} onGoToCatalog={() => setPage('home')} />
        )}

        {esAdmin && (
          <>
            {page === 'inventario' && <Inventario />}
            {page === 'compras' && <Compras />}
            {page === 'reportes' && <Reportes />}
            {page === 'usuarios' && <Usuarios />}
          </>
        )}

        {!esAdmin && PAGINAS_ADMIN.includes(page) && <SinPermisos onVolver={() => setPage('home')} />}

        {productoSeleccionado && (
          <ProductoDetalle
            producto={productos.find(p => p.id === productoSeleccionado.id) ?? productoSeleccionado}
            onClose={() => setProductoSeleccionado(null)}
            onNeedLogin={() => needLogin('favoritos')}
          />
        )}
      </main>

      <Toast />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <CatalogProvider>
          <CartProvider>
            <AdminProvider>
              <AppShell />
            </AdminProvider>
          </CartProvider>
        </CatalogProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
