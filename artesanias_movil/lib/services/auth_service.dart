import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/usuario.dart';

// Autenticación con Supabase (equivalente a la parte de auth del api.ts web).
final _supabase = Supabase.instance.client;

class AuthService {
  static bool get haySesion => _supabase.auth.currentUser != null;

  // Stream que avisa cuando el usuario inicia o cierra sesión.
  static Stream<AuthState> get cambios => _supabase.auth.onAuthStateChange;

  static Future<void> iniciarSesion(String email, String password) async {
    await _supabase.auth.signInWithPassword(email: email, password: password);
  }

  // Devuelve la sesión (null si requiere confirmación por correo).
  static Future<Session?> registrarse(String nombre, String email, String password) async {
    final res = await _supabase.auth.signUp(
      email: email,
      password: password,
      data: {'nombre': nombre},
    );
    return res.session;
  }

  static Future<void> cerrarSesion() async {
    await _supabase.auth.signOut();
  }

  // Trae el perfil (nombre + rol) del usuario con sesión.
  static Future<Usuario?> perfilActual() async {
    final user = _supabase.auth.currentUser;
    if (user == null) return null;
    final data = await _supabase.from('profiles').select().eq('id', user.id).maybeSingle();
    return Usuario(
      id: user.id,
      nombre: (data?['nombre'] as String?) ?? user.email ?? 'Usuario',
      email: user.email,
      rol: (data?['rol'] as String?) == 'Admin' ? 'Admin' : 'Cliente',
    );
  }
}
