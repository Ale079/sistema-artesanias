import 'package:flutter/material.dart';
import '../models/producto.dart';
import '../services/carrito_service.dart';
import '../theme.dart';
import '../widgets/producto_imagen.dart';

class ProductoDetalleScreen extends StatefulWidget {
  final Producto producto;
  const ProductoDetalleScreen({super.key, required this.producto});

  @override
  State<ProductoDetalleScreen> createState() => _ProductoDetalleScreenState();
}

class _ProductoDetalleScreenState extends State<ProductoDetalleScreen> {
  int cantidad = 1;

  @override
  Widget build(BuildContext context) {
    final p = widget.producto;
    final agotado = p.stock <= 0;

    return Scaffold(
      appBar: AppBar(title: const Text('Detalle')),
      body: ListView(
        children: [
          // Imagen grande
          Container(
            height: 300,
            color: kStone700.withValues(alpha: 0.4),
            child: Stack(
              alignment: Alignment.center,
              children: [
                ProductoImagen(imagenes: p.imagenes, iconSize: 90),
                if (agotado)
                  Container(
                    color: Colors.black.withValues(alpha: 0.5),
                    alignment: Alignment.center,
                    child: const Text(
                      'AGOTADO',
                      style: TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 2,
                        fontSize: 16,
                      ),
                    ),
                  ),
              ],
            ),
          ),

          Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Categoría
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                  decoration: BoxDecoration(
                    color: kNaranja.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(99),
                  ),
                  child: Text(
                    p.categoria.toUpperCase(),
                    style: const TextStyle(
                      color: kNaranja,
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1,
                    ),
                  ),
                ),
                const SizedBox(height: 14),

                // Nombre
                Text(
                  p.nombre,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 8),

                // Precio + stock
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '\$${p.precio.toStringAsFixed(0)}',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 30,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Padding(
                      padding: const EdgeInsets.only(bottom: 4),
                      child: Text(
                        agotado
                            ? 'Agotado'
                            : p.stock < 5
                                ? '¡Solo quedan ${p.stock}!'
                                : '${p.stock} disponibles',
                        style: TextStyle(
                          color: p.stock < 5 && !agotado ? Colors.redAccent : kStone400,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ],
                ),

                // Descripción
                if (p.descripcion != null && p.descripcion!.isNotEmpty) ...[
                  const SizedBox(height: 20),
                  const Divider(color: kStone700),
                  const SizedBox(height: 12),
                  Text(
                    p.descripcion!,
                    style: const TextStyle(color: kStone400, height: 1.5, fontSize: 14),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),

      // Barra inferior: cantidad + agregar al carrito
      bottomNavigationBar: agotado
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    // Selector de cantidad
                    Container(
                      decoration: BoxDecoration(
                        color: kStone800,
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Row(
                        children: [
                          IconButton(
                            onPressed: cantidad > 1 ? () => setState(() => cantidad--) : null,
                            icon: const Icon(Icons.remove),
                          ),
                          Text('$cantidad', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                          IconButton(
                            onPressed: cantidad < p.stock ? () => setState(() => cantidad++) : null,
                            icon: const Icon(Icons.add),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 12),
                    // Botón agregar (por ahora placeholder; el carrito llega en el siguiente paso)
                    Expanded(
                      child: FilledButton.icon(
                        style: FilledButton.styleFrom(
                          backgroundColor: kNaranja,
                          padding: const EdgeInsets.symmetric(vertical: 16),
                        ),
                        onPressed: () {
                          final ok = CarritoService.instance.agregar(p, cantidad);
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(
                              content: Text(ok
                                  ? '${p.nombre} agregado al carrito'
                                  : 'No hay más stock disponible'),
                              duration: const Duration(milliseconds: 1400),
                            ),
                          );
                        },
                        icon: const Icon(Icons.shopping_cart_outlined),
                        label: Text('Agregar${cantidad > 1 ? ' ($cantidad)' : ''}'),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
