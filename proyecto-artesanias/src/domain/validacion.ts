import { MIN_PASSWORD_LENGTH } from '../types/constants';

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function esEmailValido(email: string): boolean {
  return emailRegex.test(email);
}

export function validarRegistro(datos: {
  nombre: string;
  email: string;
  password: string;
  confirmacion: string;
}): string | null {
  if (!datos.nombre.trim()) return 'Escribe tu nombre';
  if (!esEmailValido(datos.email)) return 'Ingresa un correo electrónico válido';
  if (datos.password.length < MIN_PASSWORD_LENGTH)
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`;
  if (datos.password !== datos.confirmacion) return 'Las contraseñas no coinciden';
  return null;
}

export function validarProducto(datos: { nombre: string; precio: string }): string | null {
  if (!datos.nombre.trim()) return 'Falta el nombre de la pieza';
  if (!datos.precio.trim()) return 'Falta el precio de venta';
  if (Number.isNaN(Number(datos.precio))) return 'El precio debe ser un número válido';
  if (Number(datos.precio) <= 0) return 'El precio debe ser mayor a 0';
  return null;
}
