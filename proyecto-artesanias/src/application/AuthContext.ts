import { createContext, useContext } from 'react';
import type { Usuario } from '../types/domain';
import * as auth from '../infrastructure/auth';

export interface AuthContextValue {
  currentUser: Usuario | null;
  authReady: boolean;
  iniciarSesion: typeof auth.iniciarSesion;
  registrarse: typeof auth.registrarse;
  cerrarSesion: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
