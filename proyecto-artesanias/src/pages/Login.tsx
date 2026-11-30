import { useState } from 'react';
import { Lock, User, ShieldCheck, UserPlus, Mail } from 'lucide-react';
import { useAuth } from '../application/AuthContext';
import { validarRegistro } from '../domain/validacion';
import { MIN_PASSWORD_LENGTH } from '../types/constants';

interface LoginProps {
  onLoggedIn: () => void;
}

const inputClass = 'w-full pl-12 pr-4 py-4 bg-stone-50 rounded-2xl outline-none focus:ring-2 focus:ring-orange-500 transition-all font-medium text-stone-700 placeholder:text-stone-300';

function Login({ onLoggedIn }: LoginProps) {
  const { iniciarSesion, registrarse } = useAuth();
  const [modo, setModo] = useState<'login' | 'registro'>('login');
  const [cargando, setCargando] = useState(false);

  // Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Registro
  const [regNombre, setRegNombre] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regError, setRegError] = useState('');
  const [regAviso, setRegAviso] = useState('');

  const manejarLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setCargando(true);
    const { error } = await iniciarSesion(email.trim(), password);
    setCargando(false);
    if (error) {
      setLoginError('Credenciales incorrectas');
    } else {
      onLoggedIn();
    }
  };

  const manejarRegistro = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegAviso('');
    const nombre = regNombre.trim();
    const correo = regEmail.trim().toLowerCase();

    const errorValidacion = validarRegistro({
      nombre,
      email: correo,
      password: regPassword,
      confirmacion: regConfirm,
    });
    if (errorValidacion) { setRegError(errorValidacion); return; }

    setCargando(true);
    const { data, error } = await registrarse(nombre, correo, regPassword);
    setCargando(false);

    if (error) {
      setRegError(error.message === 'User already registered' ? 'Ese correo ya está registrado' : error.message);
      return;
    }
    // Si la confirmación por correo está desactivada, ya viene sesión → entramos directo.
    if (data.session) {
      onLoggedIn();
    } else {
      setRegAviso('Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.');
      setModo('login');
    }
  };

  return (
    <div className="w-full max-w-md animate-in zoom-in-95 duration-500">

      {/* Tabs */}
      <div className="flex bg-white rounded-2xl border border-stone-100 shadow-sm p-1 mb-6">
        <button
          onClick={() => setModo('login')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${modo === 'login' ? 'bg-stone-800 text-white shadow-md' : 'text-stone-400 hover:text-stone-600'}`}
        >
          <ShieldCheck size={18} /> Iniciar sesión
        </button>
        <button
          onClick={() => setModo('registro')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-sm transition-all ${modo === 'registro' ? 'bg-orange-600 text-white shadow-md' : 'text-stone-400 hover:text-stone-600'}`}
        >
          <UserPlus size={18} /> Crear cuenta
        </button>
      </div>

      <div className="bg-white p-6 md:p-10 rounded-3xl md:rounded-[3rem] shadow-2xl border border-stone-100">

        {/* LOGIN */}
        {modo === 'login' && (
          <>
            <div className="flex flex-col items-center mb-8">
              <div className="bg-orange-100 p-4 rounded-2xl text-orange-600 mb-4">
                <ShieldCheck size={40} />
              </div>
              <h2 className="text-2xl font-black text-stone-800 uppercase tracking-tighter text-center">
                Bienvenido de vuelta
              </h2>
              <p className="text-stone-400 text-[10px] font-bold uppercase tracking-widest mt-2">
                Artesanías Peninsulares
              </p>
            </div>

            <form onSubmit={manejarLogin} className="space-y-5">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  className={inputClass}
                  value={email}
                  onChange={e => { setEmail(e.target.value); setLoginError(''); }}
                  required
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="password"
                  placeholder="Contraseña"
                  className={inputClass}
                  value={password}
                  onChange={e => { setPassword(e.target.value); setLoginError(''); }}
                  required
                />
              </div>
              {loginError && (
                <div className="bg-red-50 text-red-600 text-xs font-bold p-3 rounded-xl text-center">
                  {loginError}
                </div>
              )}
              {regAviso && (
                <div className="bg-green-50 text-green-700 text-xs font-bold p-3 rounded-xl text-center">
                  {regAviso}
                </div>
              )}
              <button
                type="submit"
                disabled={cargando}
                className="w-full bg-stone-800 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-stone-900 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50"
              >
                {cargando ? 'Entrando…' : 'Entrar'}
              </button>
            </form>
          </>
        )}

        {/* REGISTRO */}
        {modo === 'registro' && (
          <>
            <div className="flex flex-col items-center mb-8">
              <div className="bg-orange-100 p-4 rounded-2xl text-orange-600 mb-4">
                <UserPlus size={40} />
              </div>
              <h2 className="text-2xl font-black text-stone-800 uppercase tracking-tighter text-center">
                Crea tu cuenta
              </h2>
              <p className="text-stone-400 text-[10px] font-bold uppercase tracking-widest mt-2">
                Es gratis y tarda menos de un minuto
              </p>
            </div>

            <form onSubmit={manejarRegistro} className="space-y-4">
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="text"
                  placeholder="Nombre completo"
                  className={inputClass}
                  value={regNombre}
                  onChange={e => { setRegNombre(e.target.value); setRegError(''); }}
                  required
                />
              </div>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  className={inputClass}
                  value={regEmail}
                  onChange={e => { setRegEmail(e.target.value); setRegError(''); }}
                  required
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="password"
                  placeholder={`Contraseña (mín. ${MIN_PASSWORD_LENGTH} caracteres)`}
                  className={inputClass}
                  value={regPassword}
                  onChange={e => { setRegPassword(e.target.value); setRegError(''); }}
                  required
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-300" size={18} />
                <input
                  type="password"
                  placeholder="Confirmar contraseña"
                  className={inputClass}
                  value={regConfirm}
                  onChange={e => { setRegConfirm(e.target.value); setRegError(''); }}
                  required
                />
              </div>
              {regError && (
                <div className="bg-red-50 text-red-600 text-xs font-bold p-3 rounded-xl text-center">
                  {regError}
                </div>
              )}
              <button
                type="submit"
                disabled={cargando}
                className="w-full bg-orange-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-orange-100 hover:bg-orange-700 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50"
              >
                {cargando ? 'Creando…' : 'Crear cuenta y continuar'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default Login;
