import { describe, it, expect } from 'vitest';
import { esEmailValido, validarRegistro, validarProducto } from '../validacion';

const ok = { nombre: 'Ana', email: 'ana@correo.com', password: 'secreto1', confirmacion: 'secreto1' };

describe('validación de correo', () => {
  it.each(['a@b.co', 'ana.perez@correo.com.mx'])('acepta %s', e => expect(esEmailValido(e)).toBe(true));
  it.each(['', 'sin-arroba', 'a@b', 'a b@c.com', '@c.com'])('rechaza "%s"', e => expect(esEmailValido(e)).toBe(false));
});

describe('validación de registro', () => {
  it('acepta datos correctos', () => expect(validarRegistro(ok)).toBeNull());
  it('exige nombre', () => expect(validarRegistro({ ...ok, nombre: '  ' })).toMatch(/nombre/i));
  it('exige correo válido', () => expect(validarRegistro({ ...ok, email: 'x' })).toMatch(/correo/i));
  it('exige contraseña de al menos 6 caracteres', () =>
    expect(validarRegistro({ ...ok, password: '123', confirmacion: '123' })).toMatch(/6 caracteres/));
  it('exige que las contraseñas coincidan', () =>
    expect(validarRegistro({ ...ok, confirmacion: 'otra' })).toMatch(/no coinciden/));
});

describe('validación de producto', () => {
  it('acepta un producto correcto', () => expect(validarProducto({ nombre: 'Hamaca', precio: '1200' })).toBeNull());
  it('exige nombre y precio', () => {
    expect(validarProducto({ nombre: '', precio: '10' })).toBeTruthy();
    expect(validarProducto({ nombre: 'X', precio: '' })).toBeTruthy();
  });
  it('rechaza precios no numéricos, cero o negativos', () => {
    expect(validarProducto({ nombre: 'X', precio: 'abc' })).toBeTruthy();
    expect(validarProducto({ nombre: 'X', precio: '0' })).toBeTruthy();
    expect(validarProducto({ nombre: 'X', precio: '-5' })).toBeTruthy();
  });
});
