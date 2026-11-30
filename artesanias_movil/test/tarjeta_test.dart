import 'package:flutter_test/flutter_test.dart';
import 'package:artesanias_movil/models/tarjeta.dart';

void main() {
  group('Tarjeta (modo demo)', () {
    test('detecta la marca por el prefijo', () {
      Tarjeta t(String n) =>
          Tarjeta.desdeFormulario(numero: n, nombre: 'ANA', vencimiento: '12/30');
      expect(t('4242 4242 4242 4242').marca, 'Visa');
      expect(t('5555 5555 5555 4444').marca, 'Mastercard');
      expect(t('3782 822463 10005').marca, 'Amex');
      expect(t('6011 0000 0000 0004').marca, 'Tarjeta');
    });

    test('solo conserva los últimos 4 dígitos, nunca el número completo', () {
      final t = Tarjeta.desdeFormulario(
          numero: '4242 4242 4242 1234', nombre: '  ANA PEREZ ', vencimiento: ' 12/30 ');
      expect(t.ultimos4, '1234');
      expect(t.nombre, 'ANA PEREZ');
      expect(t.vencimiento, '12/30');
    });
  });
}
