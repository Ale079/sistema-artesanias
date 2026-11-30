import { describe, it, expect } from 'vitest';
import { marcaTarjeta, ultimos4, tarjetaParaGuardar } from '../tarjeta';

describe('tarjeta (modo demo)', () => {
  it('detecta la marca por el prefijo', () => {
    expect(marcaTarjeta('4242 4242 4242 4242')).toBe('Visa');
    expect(marcaTarjeta('5555 5555 5555 4444')).toBe('Mastercard');
    expect(marcaTarjeta('3782 822463 10005')).toBe('Amex');
    expect(marcaTarjeta('6011 0000 0000 0004')).toBe('Tarjeta');
  });

  it('extrae los últimos 4 dígitos', () => expect(ultimos4('4242 4242 4242 1234')).toBe('1234'));

  it('NO conserva el número completo al guardar', () => {
    const t = tarjetaParaGuardar({ numero: '4242 4242 4242 4242', nombre: ' ANA PEREZ ', vencimiento: '12/30' });
    expect(t).toEqual({ ultimos4: '4242', marca: 'Visa', nombre: 'ANA PEREZ', vencimiento: '12/30' });
    expect(JSON.stringify(t)).not.toContain('4242 4242');
  });

  it('rechaza datos incompletos', () => {
    expect(tarjetaParaGuardar({ numero: '1234', nombre: 'A', vencimiento: '12/30' })).toBeNull();
    expect(tarjetaParaGuardar({ numero: '4242424242424242', nombre: '  ', vencimiento: '12/30' })).toBeNull();
    expect(tarjetaParaGuardar({ numero: '4242424242424242', nombre: 'A', vencimiento: '' })).toBeNull();
  });
});
