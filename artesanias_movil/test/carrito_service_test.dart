import 'package:flutter_test/flutter_test.dart';
import 'package:artesanias_movil/models/producto.dart';
import 'package:artesanias_movil/services/carrito_service.dart';

Producto _producto(int id, double precio, int stock) =>
    Producto(id: id, nombre: 'P$id', categoria: 'Textiles', precio: precio, stock: stock);

void main() {
  final carrito = CarritoService.instance;

  setUp(() => carrito.vaciar());

  group('CarritoService', () {
    test('agrega un producto y calcula total y número de piezas', () {
      expect(carrito.agregar(_producto(1, 1200, 10), 2), isTrue);
      expect(carrito.agregar(_producto(2, 850, 5)), isTrue);
      expect(carrito.totalItems, 3);
      expect(carrito.total, 2 * 1200 + 850);
    });

    test('nunca supera el stock disponible', () {
      final p = _producto(1, 100, 3);
      expect(carrito.agregar(p, 10), isTrue);
      expect(carrito.items.first.cantidad, 3); // recortado al stock
      expect(carrito.agregar(p), isFalse); // ya no hay más
    });

    test('rechaza productos agotados', () {
      expect(carrito.agregar(_producto(1, 100, 0)), isFalse);
      expect(carrito.items, isEmpty);
    });

    test('cambiarCantidad respeta el stock y elimina al llegar a 0', () {
      final p = _producto(1, 100, 3);
      carrito.agregar(p, 2);
      carrito.cambiarCantidad(1, 5); // excede el stock: no cambia
      expect(carrito.items.first.cantidad, 2);
      carrito.cambiarCantidad(1, 1);
      expect(carrito.items.first.cantidad, 3);
      carrito.cambiarCantidad(1, -3);
      expect(carrito.items, isEmpty);
    });

    test('notifica a los oyentes cuando cambia', () {
      var avisos = 0;
      carrito.addListener(() => avisos++);
      carrito.agregar(_producto(1, 100, 5));
      carrito.eliminar(1);
      expect(avisos, 2);
    });
  });
}
