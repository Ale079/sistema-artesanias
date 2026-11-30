import { Shield, User, ShieldCheck, ShieldOff, Users as UsersIcon } from 'lucide-react';
import { useAdmin } from '../application/AdminContext';
import { useAuth } from '../application/AuthContext';

function Usuarios() {
  const { perfiles, cambiarRol } = useAdmin();
  const { currentUser } = useAuth();

  if (!currentUser) return null;

  const admins = perfiles.filter(u => u.rol === 'Admin');
  const clientes = perfiles.filter(u => u.rol === 'Cliente');

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-stone-800 font-serif">Gestión de Personal</h1>
        <p className="text-stone-500 text-sm">
          Los usuarios se crean al registrarse en la tienda. Aquí puedes darles o quitarles acceso de administrador.
        </p>
      </header>

      {/* Resumen */}
      <div className="grid grid-cols-2 gap-4 max-w-md">
        <div className="bg-white p-5 rounded-2xl border border-stone-100 flex items-center gap-3">
          <div className="bg-orange-100 p-3 rounded-xl text-orange-600"><Shield size={20} /></div>
          <div>
            <p className="text-stone-400 text-[10px] font-bold uppercase">Administradores</p>
            <p className="font-bold text-stone-800 text-lg">{admins.length}</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-stone-100 flex items-center gap-3">
          <div className="bg-stone-100 p-3 rounded-xl text-stone-500"><UsersIcon size={20} /></div>
          <div>
            <p className="text-stone-400 text-[10px] font-bold uppercase">Clientes</p>
            <p className="font-bold text-stone-800 text-lg">{clientes.length}</p>
          </div>
        </div>
      </div>

      {/* Lista de usuarios */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {perfiles.map(u => {
          const esYo = u.username === currentUser.username;
          return (
            <div key={u.username} className="bg-white p-6 rounded-[2rem] border border-stone-100 shadow-sm flex justify-between items-center gap-4 hover:border-orange-200 transition-colors">
              <div className="flex items-center gap-4 min-w-0">
                <div className={`p-3 rounded-2xl flex-shrink-0 ${u.rol === 'Admin' ? 'bg-orange-100 text-orange-600' : 'bg-stone-100 text-stone-500'}`}>
                  {u.rol === 'Admin' ? <Shield size={20} /> : <User size={20} />}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-stone-800 truncate">{u.nombre}{esYo && <span className="text-orange-500 text-xs"> (tú)</span>}</h4>
                  <p className="text-[10px] font-mono text-stone-400 truncate">{u.email ?? '—'} · {u.rol}</p>
                </div>
              </div>

              {/* No puedes cambiar tu propio rol (evita quedarte sin admin por error) */}
              {!esYo && (
                u.rol === 'Cliente' ? (
                  <button
                    onClick={() => cambiarRol(u.username, 'Admin')}
                    className="flex items-center gap-1.5 bg-orange-50 text-orange-700 px-3 py-2 rounded-xl text-xs font-bold hover:bg-orange-100 transition-colors flex-shrink-0"
                  >
                    <ShieldCheck size={15} /> Hacer admin
                  </button>
                ) : (
                  <button
                    onClick={() => cambiarRol(u.username, 'Cliente')}
                    className="flex items-center gap-1.5 bg-stone-50 text-stone-500 px-3 py-2 rounded-xl text-xs font-bold hover:bg-red-50 hover:text-red-500 transition-colors flex-shrink-0"
                  >
                    <ShieldOff size={15} /> Quitar admin
                  </button>
                )
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default Usuarios;
