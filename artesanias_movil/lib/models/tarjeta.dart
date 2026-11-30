// Tarjeta simulada (igual que en la web: no se hace ningún cobro real).
// Por seguridad NUNCA se guarda el número completo, solo los últimos 4 dígitos y la marca.
class Tarjeta {
  final String ultimos4;
  final String marca;
  final String nombre;
  final String vencimiento;

  Tarjeta({
    required this.ultimos4,
    required this.marca,
    required this.nombre,
    required this.vencimiento,
  });

  // Construye la tarjeta a partir de lo que escribe el usuario, descartando el número completo.
  factory Tarjeta.desdeFormulario({
    required String numero,
    required String nombre,
    required String vencimiento,
  }) {
    final n = numero.replaceAll(RegExp(r'\D'), '');
    return Tarjeta(
      ultimos4: n.length >= 4 ? n.substring(n.length - 4) : n,
      marca: _marcaDe(n),
      nombre: nombre.trim(),
      vencimiento: vencimiento.trim(),
    );
  }

  // Marca de la tarjeta a partir del número (igual que en la web).
  static String _marcaDe(String n) {
    if (n.startsWith('4')) return 'Visa';
    if (RegExp(r'^5[1-5]').hasMatch(n)) return 'Mastercard';
    if (RegExp(r'^3[47]').hasMatch(n)) return 'Amex';
    return 'Tarjeta';
  }
}
