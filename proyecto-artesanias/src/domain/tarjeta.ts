import type { Tarjeta } from '../types/domain';

export function soloDigitos(texto: string): string {
  return texto.replace(/\D/g, '');
}

export function marcaTarjeta(numero: string): string {
  const n = soloDigitos(numero);
  if (n.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(n)) return 'Mastercard';
  if (/^3[47]/.test(n)) return 'Amex';
  return 'Tarjeta';
}

export function ultimos4(numero: string): string {
  return soloDigitos(numero).slice(-4);
}

/** Convierte lo que escribe el usuario en lo que sí se puede guardar (sin el número completo). */
export function tarjetaParaGuardar(
  datos: { numero: string; nombre: string; vencimiento: string }
): Tarjeta | null {
  if (soloDigitos(datos.numero).length < 13) return null;
  if (!datos.nombre.trim() || !datos.vencimiento.trim()) return null;
  return {
    ultimos4: ultimos4(datos.numero),
    marca: marcaTarjeta(datos.numero),
    nombre: datos.nombre.trim(),
    vencimiento: datos.vencimiento.trim(),
  };
}
