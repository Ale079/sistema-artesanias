import 'package:flutter/foundation.dart';
import '../models/producto.dart';
import '../models/item_carrito.dart';

// Carrito compartido en toda la app. Al ser un ChangeNotifier, las pantallas
// que lo escuchan (badge, pantalla de carrito) se actualizan solas.
class CarritoService extends ChangeNotifier {
  CarritoService._();
  static final CarritoService instance = CarritoService._();

  final List<ItemCarrito> items = [];

  int get totalItems => items.fold(0, (a, i) => a + i.cantidad);
  double get total => items.fold(0.0, (a, i) => a + i.subtotal);

  ItemCarrito? _buscar(int productoId) {
    for (final i in items) {
      if (i.producto.id == productoId) return i;
    }
    return null;
  }

  // Agrega respetando el stock. Devuelve true si se pudo agregar.
  bool agregar(Producto p, [int cantidad = 1]) {
    if (p.stock <= 0) return false;
    final existente = _buscar(p.id);
    final enCarrito = existente?.cantidad ?? 0;
    final disponible = p.stock - enCarrito;
    if (disponible <= 0) return false;
    final aAgregar = cantidad < disponible ? cantidad : disponible;
    if (existente != null) {
      existente.cantidad += aAgregar;
    } else {
      items.add(ItemCarrito(producto: p, cantidad: aAgregar));
    }
    notifyListeners();
    return true;
  }

  void cambiarCantidad(int productoId, int delta) {
    final item = _buscar(productoId);
    if (item == null) return;
    final nueva = item.cantidad + delta;
    if (nueva <= 0) {
      items.removeWhere((i) => i.producto.id == productoId);
    } else if (nueva <= item.producto.stock) {
      item.cantidad = nueva;
    }
    notifyListeners();
  }

  void eliminar(int productoId) {
    items.removeWhere((i) => i.producto.id == productoId);
    notifyListeners();
  }

  void vaciar() {
    items.clear();
    notifyListeners();
  }
}
