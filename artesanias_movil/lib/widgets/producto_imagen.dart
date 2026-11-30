import 'dart:convert';
import 'package:flutter/material.dart';
import '../theme.dart';

// Muestra la foto del producto. Soporta imágenes en base64 (como las guarda
// la web) o URLs http. Si no hay o falla, muestra un ícono de respaldo.
class ProductoImagen extends StatelessWidget {
  final List<String> imagenes;
  final double iconSize;
  const ProductoImagen({super.key, required this.imagenes, this.iconSize = 42});

  @override
  Widget build(BuildContext context) {
    if (imagenes.isEmpty) return _icono();
    final src = imagenes.first;

    // URL normal
    if (src.startsWith('http')) {
      return Image.network(
        src,
        fit: BoxFit.cover,
        width: double.infinity,
        height: double.infinity,
        errorBuilder: (context, error, stack) => _icono(),
      );
    }

    // Imagen en base64 (posible prefijo "data:image/...;base64,")
    try {
      final base64Str = src.contains(',') ? src.split(',').last : src;
      final bytes = base64Decode(base64Str);
      return Image.memory(
        bytes,
        fit: BoxFit.cover,
        width: double.infinity,
        height: double.infinity,
        errorBuilder: (context, error, stack) => _icono(),
      );
    } catch (_) {
      return _icono();
    }
  }

  Widget _icono() => Center(
        child: Icon(Icons.shopping_bag_outlined, color: kStone400, size: iconSize),
      );
}
