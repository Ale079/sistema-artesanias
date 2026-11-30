// Modelo de datos de un producto (equivalente a la interfaz Producto de la web).
class Producto {
  final int id;
  final String nombre;
  final String categoria;
  final double precio;
  final int stock;
  final String? descripcion;
  final List<String> imagenes;

  Producto({
    required this.id,
    required this.nombre,
    required this.categoria,
    required this.precio,
    required this.stock,
    this.descripcion,
    this.imagenes = const [],
  });

  // Convierte una fila de Supabase (Map) en un objeto Producto.
  factory Producto.fromMap(Map<String, dynamic> map) {
    return Producto(
      id: map['id'] as int,
      nombre: (map['nombre'] as String?) ?? '',
      categoria: (map['categoria'] as String?) ?? '',
      precio: (map['precio'] as num?)?.toDouble() ?? 0,
      stock: (map['stock'] as int?) ?? 0,
      descripcion: map['descripcion'] as String?,
      imagenes: (map['imagenes'] as List?)?.map((e) => e.toString()).toList() ?? const [],
    );
  }
}
