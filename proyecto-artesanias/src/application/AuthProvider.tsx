import { useEffect, useState, type ReactNode } from 'react';
import type { Usuario } from '../types/domain';
import * as auth from '../infrastructure/auth';
import { AuthContext } from './AuthContext';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<Usuario | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    auth.getUsuarioActual().then(u => { setCurrentUser(u); setAuthReady(true); });
    return auth.onAuthChange(setCurrentUser);
  }, []);

  const cerrarSesion = async () => {
    await auth.cerrarSesion();
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        authReady,
        iniciarSesion: auth.iniciarSesion,
        registrarse: auth.registrarse,
        cerrarSesion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
