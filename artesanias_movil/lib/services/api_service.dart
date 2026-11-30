import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/producto.dart';
import '../models/item_carrito.dart';
import '../models/tarjeta.dart';

// Acceso a datos: aquí viven las consultas a Supabase (como el api.ts de la web).
final supabase = Supabase.instance.client;

class ApiService {
  // Trae todos los productos del catálogo.
  static Future<List<Producto>> fetchProductos() async {
    final data = await supabase.from('productos').select().order('id');
    return (data as List)
        .map((fila) => Producto.fromMap(fila as Map<String, dynamic>))
        .toList();
  }

  // ── Tarjeta guardada del usuario ──
  static Future<Tarjeta?> fetchTarjeta(String userId) async {
    final data = await supabase.from('tarjetas').select().eq('user_id', userId).maybeSingle();
    if (data == null) return null;
    return Tarjeta(
      ultimos4: (data['ultimos_4'] as String?) ?? '',
      marca: (data['marca'] as String?) ?? 'Tarjeta',
      nombre: (data['nombre'] as String?) ?? '',
      vencimiento: (data['vencimiento'] as String?) ?? '',
    );
  }

  static Future<void> guardarTarjeta(String userId, Tarjeta t) async {
    await supabase.from('tarjetas').upsert({
      'user_id': userId,
      'ultimos_4': t.ultimos4,
      'marca': t.marca,
      'nombre': t.nombre,
      'vencimiento': t.vencimiento,
    });
  }

  static Future<void> eliminarTarjeta(String userId) async {
    await supabase.from('tarjetas').delete().eq('user_id', userId);
  }

  // ── Pago con Stripe (API externa, modo prueba) ──
  // Pide a la Edge Function crear-checkout una sesión de pago. El servidor toma los
  // precios de la base de datos; la app solo manda id y cantidad.
  static Future<({String url, String id})> crearCheckout(List<ItemCarrito> items) async {
    final renglones = items
        .map((i) => {'producto_id': i.producto.id, 'cantidad': i.cantidad})
        .toList();
    try {
      final res = await supabase.functions.invoke(
        'crear-checkout',
        body: {'items': renglones, 'origen': 'movil'},
      );
      final data = res.data as Map<String, dynamic>;
      return (url: data['url'] as String, id: data['id'] as String);
    } on FunctionException catch (e) {
      throw Exception(mensajeDeFuncion(e));
    }
  }

  // Verifica en el servidor (contra Stripe) que la sesión esté pagada y registra la venta.
  // Devuelve true si quedó confirmada, false si el pago todavía no se completa.
  static Future<bool> confirmarPago(String sessionId) async {
    try {
      await supabase.functions.invoke('confirmar-pago', body: {'session_id': sessionId});
      return true;
    } on FunctionException catch (e) {
      if (e.status == 402) return false; // aún no está pagada
      throw Exception(mensajeDeFuncion(e));
    }
  }

  // Las Edge Functions responden { "error": "..." }; extraemos ese texto.
  static String mensajeDeFuncion(FunctionException e) {
    final d = e.details;
    if (d is Map && d['error'] != null) return d['error'].toString();
    return 'No se pudo completar el pago. Intenta de nuevo.';
  }

  // ── Registrar la venta ──
  // Una sola llamada transaccional (función SQL crear_venta): el servidor toma el
  // precio de la base de datos, valida el stock y lo descuenta. Si no hay existencias
  // lanza una excepción con el mensaje correspondiente.
  static Future<void> registrarVenta(List<ItemCarrito> items) async {
    final renglones = items
        .map((i) => {'producto_id': i.producto.id, 'cantidad': i.cantidad})
        .toList();
    await supabase.rpc('crear_venta', params: {'p_items': renglones});
  }
}
