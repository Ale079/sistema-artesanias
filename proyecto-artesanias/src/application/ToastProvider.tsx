import { useRef, useState, type ReactNode } from 'react';
import { ToastContext } from './ToastContext';
import { TOAST_DURACION_MS } from '../types/constants';

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const mostrarToast = (mensaje: string) => {
    setToast(mensaje);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), TOAST_DURACION_MS);
  };

  return (
    <ToastContext.Provider value={{ toast, mostrarToast }}>
      {children}
    </ToastContext.Provider>
  );
}
