import 'dart:async';
import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config.dart';
import '../models/tarjeta.dart';
import '../models/usuario.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../services/carrito_service.dart';
import '../theme.dart';
import '../widgets/producto_imagen.dart';
import 'login_screen.dart';

class CarritoScreen extends StatefulWidget {
  const CarritoScreen({super.key});

  @override
  State<CarritoScreen> createState() => _CarritoScreenState();
}

class _CarritoScreenState extends State<CarritoScreen> with WidgetsBindingObserver {
  final carrito = CarritoService.instance;
  Usuario? _usuario;
  Tarjeta? _tarjeta;
  bool _cargandoDatos = true;
  bool _procesando = false;
  StreamSubscription<AuthState>? _authSub;

  // Sesión de Stripe abierta en el navegador que todavía no se ha confirmado.
  String? _sesionPendiente;
  bool _verificando = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _cargar();
    _authSub = AuthService.cambios.listen((_) => _cargar());
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _authSub?.cancel();
    super.dispose();
  }

  // Al volver del navegador (donde se paga en Stripe) se verifica el pago solo.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && _sesionPendiente != null) {
      _verificarPago(manual: false);
    }
  }

  // Abre Stripe Checkout en el navegador del teléfono.
  Future<void> _pagarConStripe() async {
    if (_usuario == null || carrito.items.isEmpty) return;
    setState(() => _procesando = true);
    try {
      final sesion = await ApiService.crearCheckout(carrito.items);
      _sesionPendiente = sesion.id;
      final abierto = await launchUrl(Uri.parse(sesion.url), mode: LaunchMode.externalApplication);
      if (!abierto) throw Exception('No se pudo abrir el navegador para completar el pago.');
    } catch (e) {
      _sesionPendiente = null;
      _avisar(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _procesando = false);
    }
  }

  // Confirma con el servidor (que le pregunta a Stripe) que el pago se completó.
  Future<void> _verificarPago({required bool manual}) async {
    final sesion = _sesionPendiente;
    if (sesion == null || _verificando) return;
    setState(() => _verificando = true);
    try {
      final confirmado = await ApiService.confirmarPago(sesion);
      if (confirmado) {
        _sesionPendiente = null;
        carrito.vaciar();
        await _mostrarPedidoConfirmado();
        if (mounted) Navigator.pop(context); // volver al catálogo
      } else if (manual) {
        _avisar('Aún no vemos tu pago. Termina el pago en Stripe y vuelve a intentarlo.');
      }
    } catch (e) {
      _sesionPendiente = null; // error definitivo (p. ej. reembolsado por falta de stock)
      _avisar(e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => _verificando = false);
    }
  }

  void _avisar(String mensaje) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(mensaje)));
  }

  Future<void> _mostrarPedidoConfirmado() async {
    if (!mounted) return;
    await showDialog(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: kStone800,
        title: const Row(children: [
          Icon(Icons.check_circle, color: Colors.greenAccent),
          SizedBox(width: 10),
          Text('¡Pedido confirmado!', style: TextStyle(color: Colors.white, fontSize: 18)),
        ]),
        content: const Text('Gracias por tu compra. Tu pago se recibió y tu pedido quedó registrado.',
            style: TextStyle(color: kStone400)),
        actions: [
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: kNaranja),
            onPressed: () => Navigator.pop(context),
            child: const Text('Aceptar'),
          ),
        ],
      ),
    );
  }

  Future<void> _cargar() async {
    final u = await AuthService.perfilActual();
    Tarjeta? t;
    if (u != null) t = await ApiService.fetchTarjeta(u.id);
    if (mounted) setState(() { _usuario = u; _tarjeta = t; _cargandoDatos = false; });
  }

  Future<void> _agregarTarjeta() async {
    final numero = TextEditingController();
    final nombre = TextEditingController();
    final venc = TextEditingController();
    final cvv = TextEditingController();

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: kStone800,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(
          left: 20, right: 20, top: 20,
          bottom: MediaQuery.of(ctx).viewInsets.bottom + 20,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(children: [
              Icon(Icons.credit_card, color: kNaranja),
              SizedBox(width: 8),
              Text('Agregar tarjeta', style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold)),
            ]),
            const SizedBox(height: 16),
            _campo(numero, 'Número de tarjeta', tipo: TextInputType.number),
            const SizedBox(height: 10),
            _campo(nombre, 'Nombre en la tarjeta'),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(child: _campo(venc, 'MM/AA', tipo: TextInputType.number)),
              const SizedBox(width: 10),
              Expanded(child: _campo(cvv, 'CVV', tipo: TextInputType.number)),
            ]),
            const SizedBox(height: 10),
            const Text('🔒 Pago simulado — no se realiza ningún cargo real.',
                style: TextStyle(color: kStone400, fontSize: 11)),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                style: FilledButton.styleFrom(backgroundColor: kNaranja, padding: const EdgeInsets.symmetric(vertical: 14)),
                onPressed: () async {
                  final digitos = numero.text.replaceAll(RegExp(r'\D'), '');
                  if (digitos.length < 13 || nombre.text.trim().isEmpty || venc.text.trim().isEmpty) return;
                  final t = Tarjeta.desdeFormulario(numero: numero.text, nombre: nombre.text, vencimiento: venc.text);
                  await ApiService.guardarTarjeta(_usuario!.id, t);
                  if (mounted) setState(() => _tarjeta = t);
                  if (ctx.mounted) Navigator.pop(ctx);
                },
                child: const Text('Guardar tarjeta', style: TextStyle(fontWeight: FontWeight.bold)),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _campo(TextEditingController c, String hint, {TextInputType? tipo}) => TextField(
        controller: c,
        keyboardType: tipo,
        style: const TextStyle(color: Colors.white),
        decoration: InputDecoration(
          hintText: hint,
          filled: true,
          fillColor: kStone900,
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide.none),
        ),
      );

  Future<void> _vaciarCarrito() async {
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: kStone800,
        title: const Text('¿Vaciar carrito?', style: TextStyle(color: Colors.white)),
        content: const Text('Se quitarán todos los productos del carrito.', style: TextStyle(color: kStone400)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.redAccent),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Vaciar'),
          ),
        ],
      ),
    );
    if (confirmar == true) carrito.vaciar();
  }

  Future<void> _quitarTarjeta() async {
    final confirmar = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: kStone800,
        title: const Text('¿Quitar esta tarjeta guardada?', style: TextStyle(color: Colors.white)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancelar')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Colors.redAccent),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Quitar'),
          ),
        ],
      ),
    );
    if (confirmar == true && _usuario != null) {
      await ApiService.eliminarTarjeta(_usuario!.id);
      if (mounted) setState(() => _tarjeta = null);
    }
  }

  Future<void> _confirmarPedido() async {
    if (_usuario == null) return;
    setState(() => _procesando = true);
    try {
      await ApiService.registrarVenta(carrito.items);
      carrito.vaciar();
      if (!mounted) return;
      await showDialog(
        context: context,
        builder: (_) => AlertDialog(
          backgroundColor: kStone800,
          title: const Row(children: [
            Icon(Icons.check_circle, color: Colors.greenAccent),
            SizedBox(width: 10),
            Text('¡Pedido confirmado!', style: TextStyle(color: Colors.white, fontSize: 18)),
          ]),
          content: const Text('Gracias por tu compra. Tu pedido quedó registrado.',
              style: TextStyle(color: kStone400)),
          actions: [
            FilledButton(
              style: FilledButton.styleFrom(backgroundColor: kNaranja),
              onPressed: () => Navigator.pop(context),
              child: const Text('Aceptar'),
            ),
          ],
        ),
      );
      if (mounted) Navigator.pop(context); // volver al catálogo
    } catch (e) {
      if (mounted) {
        // Si el servidor rechazó el pedido (p. ej. "Stock insuficiente…") se muestra su mensaje.
        final mensaje = e is PostgrestException && e.message.isNotEmpty
            ? e.message
            : 'No se pudo procesar el pedido. Intenta de nuevo.';
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(mensaje)));
      }
    } finally {
      if (mounted) setState(() => _procesando = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mi carrito'),
        actions: [
          ListenableBuilder(
            listenable: carrito,
            builder: (context, _) => carrito.items.isEmpty
                ? const SizedBox.shrink()
                : TextButton.icon(
                    onPressed: _vaciarCarrito,
                    icon: const Icon(Icons.delete_outline, size: 18, color: kStone400),
                    label: const Text('Vaciar', style: TextStyle(color: kStone400, fontWeight: FontWeight.bold)),
                  ),
          ),
        ],
      ),
      body: ListenableBuilder(
        listenable: carrito,
        builder: (context, _) {
          if (carrito.items.isEmpty) {
            return Center(
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.shopping_cart_outlined, color: kStone400, size: 56),
                const SizedBox(height: 12),
                const Text('Tu carrito está vacío', style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                const Text('Agrega artesanías desde el catálogo.', style: TextStyle(color: kStone400)),
                const SizedBox(height: 20),
                FilledButton.icon(
                  style: FilledButton.styleFrom(backgroundColor: kNaranja),
                  onPressed: () => Navigator.pop(context),
                  icon: const Icon(Icons.storefront_outlined),
                  label: const Text('Ver catálogo', style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ]),
            );
          }

          return ListView(
            padding: const EdgeInsets.all(16),
            children: [
              ...carrito.items.map((item) => Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(color: kStone800, borderRadius: BorderRadius.circular(18)),
                    child: Row(children: [
                      ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: SizedBox(
                          width: 56, height: 56,
                          child: ProductoImagen(imagenes: item.producto.imagenes, iconSize: 22),
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(item.producto.categoria.toUpperCase(),
                              style: const TextStyle(color: kStone400, fontSize: 9, fontWeight: FontWeight.w800, letterSpacing: 1)),
                          const SizedBox(height: 2),
                          Text(item.producto.nombre, maxLines: 1, overflow: TextOverflow.ellipsis,
                              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 2),
                          Text('\$${item.producto.precio.toStringAsFixed(0)} c/u',
                              style: const TextStyle(color: kNaranja, fontWeight: FontWeight.bold, fontSize: 13)),
                          const SizedBox(height: 6),
                          Row(children: [
                            _botonCantidad(Icons.remove, () => carrito.cambiarCantidad(item.producto.id, -1)),
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                              child: Text('${item.cantidad}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                            ),
                            _botonCantidad(Icons.add, () => carrito.cambiarCantidad(item.producto.id, 1)),
                            const Spacer(),
                            IconButton(
                              onPressed: () => carrito.eliminar(item.producto.id),
                              icon: const Icon(Icons.delete_outline, color: kStone400, size: 20),
                            ),
                          ]),
                        ]),
                      ),
                    ]),
                  )),
              const SizedBox(height: 8),
              // Total
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: kStone800, borderRadius: BorderRadius.circular(18)),
                child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                  const Text('Total', style: TextStyle(color: kStone400, fontSize: 16, fontWeight: FontWeight.bold)),
                  Text('\$${carrito.total.toStringAsFixed(0)}',
                      style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w900)),
                ]),
              ),
              const SizedBox(height: 16),
              _seccionPago(),
            ],
          );
        },
      ),
    );
  }

  Widget _botonCantidad(IconData icon, VoidCallback onTap) => InkWell(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: kStone900, borderRadius: BorderRadius.circular(8)),
          child: Icon(icon, size: 16, color: Colors.white),
        ),
      );

  Widget _seccionPago() {
    if (_cargandoDatos) {
      return const Center(child: Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator(color: kNaranja)));
    }

    // No hay sesión
    if (_usuario == null) {
      return FilledButton.icon(
        style: FilledButton.styleFrom(backgroundColor: kNaranja, padding: const EdgeInsets.symmetric(vertical: 16)),
        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const LoginScreen())),
        icon: const Icon(Icons.login),
        label: const Text('Inicia sesión para pagar', style: TextStyle(fontWeight: FontWeight.bold)),
      );
    }

    // Con sesión y pagos con Stripe: se paga en la página segura de Stripe
    if (SupabaseConfig.pagosStripe) {
      return Column(children: [
        SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: kNaranja, padding: const EdgeInsets.symmetric(vertical: 16)),
            onPressed: (_procesando || _verificando) ? null : _pagarConStripe,
            icon: (_procesando || _verificando)
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                : const Icon(Icons.credit_card),
            label: Text(
              _verificando ? 'Verificando pago…' : (_procesando ? 'Abriendo Stripe…' : 'Pagar con tarjeta'),
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
          ),
        ),
        if (_sesionPendiente != null) ...[
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: kNaranja,
                side: const BorderSide(color: kNaranja),
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
              onPressed: _verificando ? null : () => _verificarPago(manual: true),
              icon: const Icon(Icons.refresh),
              label: const Text('Ya pagué, verificar mi pago', style: TextStyle(fontWeight: FontWeight.bold)),
            ),
          ),
        ],
        const SizedBox(height: 10),
        const Text(
          '🔒 Pago seguro con Stripe (modo prueba). Tarjeta de prueba: 4242 4242 4242 4242.',
          textAlign: TextAlign.center,
          style: TextStyle(color: kStone400, fontSize: 11),
        ),
      ]);
    }

    // Con sesión, sin tarjeta
    if (_tarjeta == null) {
      return OutlinedButton.icon(
        style: OutlinedButton.styleFrom(
          foregroundColor: kNaranja,
          side: const BorderSide(color: kNaranja),
          padding: const EdgeInsets.symmetric(vertical: 16),
        ),
        onPressed: _agregarTarjeta,
        icon: const Icon(Icons.credit_card),
        label: const Text('Agregar tarjeta de pago', style: TextStyle(fontWeight: FontWeight.bold)),
      );
    }

    // Con tarjeta → confirmar
    return Column(children: [
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: const LinearGradient(colors: [kStone800, kStone700]),
          borderRadius: BorderRadius.circular(18),
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            const Icon(Icons.credit_card, color: kNaranja),
            Text(_tarjeta!.marca.toUpperCase(),
                style: const TextStyle(color: kStone400, fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: 1.5)),
          ]),
          const SizedBox(height: 14),
          Text('•••• ${_tarjeta!.ultimos4}',
              style: const TextStyle(color: Colors.white, fontSize: 18, letterSpacing: 3, fontWeight: FontWeight.bold)),
          const SizedBox(height: 8),
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text(_tarjeta!.nombre.toUpperCase(), style: const TextStyle(color: kStone400, fontSize: 12)),
            Text(_tarjeta!.vencimiento, style: const TextStyle(color: kStone400, fontSize: 12)),
          ]),
        ]),
      ),
      Row(mainAxisAlignment: MainAxisAlignment.center, children: [
        TextButton(onPressed: _agregarTarjeta, child: const Text('Usar otra tarjeta', style: TextStyle(color: kStone400))),
        const SizedBox(width: 8),
        TextButton.icon(
          onPressed: _quitarTarjeta,
          icon: const Icon(Icons.delete_outline, size: 16, color: Colors.redAccent),
          label: const Text('Quitar tarjeta', style: TextStyle(color: Colors.redAccent)),
        ),
      ]),
      const SizedBox(height: 4),
      SizedBox(
        width: double.infinity,
        child: FilledButton.icon(
          style: FilledButton.styleFrom(backgroundColor: kNaranja, padding: const EdgeInsets.symmetric(vertical: 16)),
          onPressed: _procesando ? null : _confirmarPedido,
          icon: _procesando
              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
              : const Icon(Icons.check_circle_outline),
          label: Text(_procesando ? 'Procesando…' : 'Confirmar pedido', style: const TextStyle(fontWeight: FontWeight.bold)),
        ),
      ),
    ]);
  }
}
