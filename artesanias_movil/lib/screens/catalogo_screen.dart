import 'dart:async';
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/producto.dart';
import '../models/usuario.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../services/carrito_service.dart';
import '../theme.dart';
import '../widgets/producto_imagen.dart';
import 'producto_detalle_screen.dart';
import 'login_screen.dart';
import 'carrito_screen.dart';

class CatalogoScreen extends StatefulWidget {
  const CatalogoScreen({super.key});

  @override
  State<CatalogoScreen> createState() => _CatalogoScreenState();
}

class _CatalogoScreenState extends State<CatalogoScreen> {
  late Future<List<Producto>> _futuroProductos;
  Usuario? _usuario;
  StreamSubscription<AuthState>? _authSub;
  String _busqueda = '';

  @override
  void initState() {
    super.initState();
    // Al abrir la pantalla, pedimos los productos a Supabase.
    _futuroProductos = ApiService.fetchProductos();
    // Cargamos el usuario y escuchamos cambios de sesión (login/logout).
    _cargarUsuario();
    _authSub = AuthService.cambios.listen((_) => _cargarUsuario());
  }

  @override
  void dispose() {
    _authSub?.cancel();
    super.dispose();
  }

  Future<void> _cargarUsuario() async {
    final u = await AuthService.perfilActual();
    if (mounted) setState(() => _usuario = u);
  }

  void _irALogin() {
    Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen()));
  }

  Future<void> _cerrarSesion() async {
    await AuthService.cerrarSesion();
  }

  // Encabezado del catálogo (como el "hero" de la versión web).
  Widget _hero() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 4),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            decoration: BoxDecoration(
              color: kStone800,
              borderRadius: BorderRadius.circular(99),
            ),
            child: const Text(
              'TRADICIÓN YUCATECA · MÉRIDA',
              style: TextStyle(color: kStone400, fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: 1.5),
            ),
          ),
          const SizedBox(height: 18),
          RichText(
            textAlign: TextAlign.center,
            text: const TextSpan(
              children: [
                TextSpan(
                  text: 'El arte de ',
                  style: TextStyle(color: Colors.white, fontSize: 34, fontWeight: FontWeight.bold, height: 1.1),
                ),
                TextSpan(
                  text: 'Yucatán',
                  style: TextStyle(color: kNaranja, fontSize: 34, fontWeight: FontWeight.bold, fontStyle: FontStyle.italic, height: 1.1),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          const Text(
            'Artesanías únicas, hechas a mano por artesanos locales.',
            textAlign: TextAlign.center,
            style: TextStyle(color: kStone400, fontSize: 14, height: 1.4),
          ),
          const SizedBox(height: 22),
          TextField(
            onChanged: (v) => setState(() => _busqueda = v),
            style: const TextStyle(color: Colors.white),
            decoration: InputDecoration(
              hintText: 'Buscar artesanías...',
              hintStyle: const TextStyle(color: kStone400),
              prefixIcon: const Icon(Icons.search, color: kStone400),
              filled: true,
              fillColor: kStone800,
              contentPadding: const EdgeInsets.symmetric(vertical: 12),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
            ),
          ),
          const SizedBox(height: 18),
          const Align(
            alignment: Alignment.centerLeft,
            child: Text(
              'Catálogo',
              style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
    );
  }

  // Vuelve a cargar (para "deslizar hacia abajo para refrescar").
  Future<void> _recargar() async {
    setState(() {
      _futuroProductos = ApiService.fetchProductos();
    });
    await _futuroProductos;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: RichText(
          text: const TextSpan(
            children: [
              TextSpan(
                text: 'ARTESANÍAS ',
                style: TextStyle(
                  color: kNaranja,
                  fontWeight: FontWeight.w900,
                  fontSize: 18,
                  letterSpacing: -0.5,
                ),
              ),
              TextSpan(
                text: 'Peninsulares',
                style: TextStyle(
                  color: kStone400,
                  fontStyle: FontStyle.italic,
                  fontWeight: FontWeight.w300,
                  fontSize: 18,
                ),
              ),
            ],
          ),
        ),
        actions: [
          // Carrito con contador
          ListenableBuilder(
            listenable: CarritoService.instance,
            builder: (context, _) {
              final n = CarritoService.instance.totalItems;
              return Stack(
                alignment: Alignment.center,
                children: [
                  IconButton(
                    icon: const Icon(Icons.shopping_cart_outlined, color: Colors.white),
                    onPressed: () => Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => const CarritoScreen()),
                    ),
                  ),
                  if (n > 0)
                    Positioned(
                      right: 6,
                      top: 6,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: const BoxDecoration(color: kNaranja, shape: BoxShape.circle),
                        constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
                        child: Text('$n',
                            textAlign: TextAlign.center,
                            style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                      ),
                    ),
                ],
              );
            },
          ),
          if (_usuario == null)
            TextButton.icon(
              onPressed: _irALogin,
              icon: const Icon(Icons.person_outline, color: kNaranja, size: 20),
              label: const Text('Acceso', style: TextStyle(color: kNaranja, fontWeight: FontWeight.bold)),
            )
          else
            PopupMenuButton<String>(
              icon: const Icon(Icons.account_circle, color: kNaranja),
              color: kStone800,
              onSelected: (v) { if (v == 'salir') _cerrarSesion(); },
              itemBuilder: (_) => [
                PopupMenuItem<String>(
                  enabled: false,
                  child: Text(_usuario!.nombre, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                ),
                const PopupMenuDivider(),
                const PopupMenuItem<String>(
                  value: 'salir',
                  child: Row(
                    children: [
                      Icon(Icons.logout, size: 18, color: Colors.redAccent),
                      SizedBox(width: 10),
                      Text('Cerrar sesión', style: TextStyle(color: Colors.redAccent)),
                    ],
                  ),
                ),
              ],
            ),
          const SizedBox(width: 8),
        ],
      ),
      body: FutureBuilder<List<Producto>>(
        future: _futuroProductos,
        builder: (context, snapshot) {
          // 1) Cargando…
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator(color: kNaranja));
          }
          // 2) Error
          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.error_outline, color: kStone400, size: 40),
                    const SizedBox(height: 12),
                    Text(
                      'No se pudieron cargar los productos.\n${snapshot.error}',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: kStone400),
                    ),
                    const SizedBox(height: 16),
                    FilledButton(onPressed: _recargar, child: const Text('Reintentar')),
                  ],
                ),
              ),
            );
          }

          final productos = snapshot.data ?? [];
          if (productos.isEmpty) {
            return const Center(
              child: Text('No hay productos todavía.', style: TextStyle(color: kStone400)),
            );
          }

          final filtrados = _busqueda.trim().isEmpty
              ? productos
              : productos.where((p) => p.nombre.toLowerCase().contains(_busqueda.trim().toLowerCase())).toList();

          // 3) Lista de productos
          return RefreshIndicator(
            onRefresh: _recargar,
            color: kNaranja,
            child: CustomScrollView(
              physics: const AlwaysScrollableScrollPhysics(),
              slivers: [
                SliverToBoxAdapter(child: _hero()),
                if (filtrados.isEmpty)
                  const SliverToBoxAdapter(
                    child: Padding(
                      padding: EdgeInsets.all(32),
                      child: Center(
                        child: Text('No encontramos artesanías con ese nombre.', style: TextStyle(color: kStone400)),
                      ),
                    ),
                  )
                else
                  SliverPadding(
                    padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
                    sliver: SliverGrid(
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 2,
                        crossAxisSpacing: 14,
                        mainAxisSpacing: 14,
                        childAspectRatio: 0.66,
                      ),
                      delegate: SliverChildBuilderDelegate(
                        (context, i) => _TarjetaProducto(producto: filtrados[i]),
                        childCount: filtrados.length,
                      ),
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}

// ── Tarjeta de un producto ──
class _TarjetaProducto extends StatelessWidget {
  final Producto producto;
  const _TarjetaProducto({required this.producto});

  @override
  Widget build(BuildContext context) {
    final agotado = producto.stock <= 0;

    return GestureDetector(
      onTap: () {
        Navigator.push(
          context,
          MaterialPageRoute(builder: (_) => ProductoDetalleScreen(producto: producto)),
        );
      },
      child: Container(
      decoration: BoxDecoration(
        color: kStone800,
        borderRadius: BorderRadius.circular(24),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Imagen del producto (foto real o ícono de respaldo)
          Expanded(
            child: Container(
              width: double.infinity,
              color: kStone700.withValues(alpha: 0.4),
              child: Stack(
                alignment: Alignment.center,
                children: [
                  ProductoImagen(imagenes: producto.imagenes),
                  if (agotado)
                    Container(
                      color: Colors.black.withValues(alpha: 0.5),
                      alignment: Alignment.center,
                      child: const Text(
                        'AGOTADO',
                        style: TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1,
                          fontSize: 12,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
          // Info
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  producto.categoria.toUpperCase(),
                  style: const TextStyle(
                    color: kNaranja,
                    fontSize: 9,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  producto.nombre,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  agotado
                      ? 'Agotado'
                      : producto.stock < 5
                          ? '¡Solo quedan ${producto.stock}!'
                          : '${producto.stock} disponibles',
                  style: TextStyle(
                    color: producto.stock < 5 && !agotado ? Colors.redAccent : kStone400,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  '\$${producto.precio.toStringAsFixed(0)}',
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w900,
                    fontSize: 18,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      ),
    );
  }
}
