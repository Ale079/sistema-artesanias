// Datos del usuario con sesión (nombre y rol vienen de la tabla profiles).
class Usuario {
  final String id;
  final String nombre;
  final String? email;
  final String rol; // 'Admin' | 'Cliente'

  Usuario({
    required this.id,
    required this.nombre,
    this.email,
    required this.rol,
  });
}
