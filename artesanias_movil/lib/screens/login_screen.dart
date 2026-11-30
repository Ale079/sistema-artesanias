import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../services/auth_service.dart';
import '../theme.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  bool esRegistro = false;
  bool cargando = false;
  String? error;
  String? aviso;

  final _nombre = TextEditingController();
  final _email = TextEditingController();
  final _pass = TextEditingController();
  final _confirm = TextEditingController();

  @override
  void dispose() {
    _nombre.dispose();
    _email.dispose();
    _pass.dispose();
    _confirm.dispose();
    super.dispose();
  }

  Future<void> _enviar() async {
    final email = _email.text.trim();
    final pass = _pass.text;

    if (esRegistro) {
      if (_nombre.text.trim().isEmpty) return setState(() => error = 'Escribe tu nombre');
      if (pass.length < 6) return setState(() => error = 'La contraseña debe tener al menos 6 caracteres');
      if (pass != _confirm.text) return setState(() => error = 'Las contraseñas no coinciden');
    }

    setState(() { cargando = true; error = null; aviso = null; });
    try {
      if (esRegistro) {
        final session = await AuthService.registrarse(_nombre.text.trim(), email, pass);
        if (!mounted) return;
        if (session == null) {
          setState(() { esRegistro = false; aviso = 'Cuenta creada. Ahora inicia sesión.'; });
        } else {
          Navigator.pop(context);
        }
      } else {
        await AuthService.iniciarSesion(email, pass);
        if (!mounted) return;
        Navigator.pop(context);
      }
    } on AuthException catch (e) {
      final msg = e.message.toLowerCase();
      setState(() {
        if (msg.contains('invalid')) {
          error = 'Credenciales incorrectas';
        } else if (msg.contains('already registered')) {
          error = 'Ese correo ya está registrado';
        } else {
          error = e.message;
        }
      });
    } catch (_) {
      setState(() => error = 'Ocurrió un error. Intenta de nuevo.');
    } finally {
      if (mounted) setState(() => cargando = false);
    }
  }

  InputDecoration _dec(String hint, IconData icon) => InputDecoration(
        hintText: hint,
        prefixIcon: Icon(icon, color: kStone400),
        filled: true,
        fillColor: kStone800,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: BorderSide.none,
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(esRegistro ? 'Crear cuenta' : 'Iniciar sesión')),
      body: ListView(
        padding: const EdgeInsets.all(24),
        children: [
          const SizedBox(height: 12),
          Center(
            child: Container(
              padding: const EdgeInsets.all(18),
              decoration: BoxDecoration(
                color: kNaranja.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(24),
              ),
              child: Icon(esRegistro ? Icons.person_add_alt_1 : Icons.verified_user_outlined,
                  color: kNaranja, size: 40),
            ),
          ),
          const SizedBox(height: 16),
          Text(
            esRegistro ? 'Crea tu cuenta' : 'Bienvenido de vuelta',
            textAlign: TextAlign.center,
            style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 28),

          if (esRegistro) ...[
            TextField(controller: _nombre, decoration: _dec('Nombre completo', Icons.person_outline)),
            const SizedBox(height: 14),
          ],
          TextField(
            controller: _email,
            keyboardType: TextInputType.emailAddress,
            decoration: _dec('Correo electrónico', Icons.mail_outline),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _pass,
            obscureText: true,
            decoration: _dec('Contraseña', Icons.lock_outline),
          ),
          if (esRegistro) ...[
            const SizedBox(height: 14),
            TextField(
              controller: _confirm,
              obscureText: true,
              decoration: _dec('Confirmar contraseña', Icons.lock_outline),
            ),
          ],

          if (error != null) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.red.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(error!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.redAccent, fontWeight: FontWeight.bold)),
            ),
          ],
          if (aviso != null) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: Colors.green.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(aviso!, textAlign: TextAlign.center, style: const TextStyle(color: Colors.greenAccent, fontWeight: FontWeight.bold)),
            ),
          ],

          const SizedBox(height: 24),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: kNaranja,
              padding: const EdgeInsets.symmetric(vertical: 16),
            ),
            onPressed: cargando ? null : _enviar,
            child: Text(
              cargando ? 'Un momento…' : (esRegistro ? 'Crear cuenta y continuar' : 'Entrar'),
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
            ),
          ),
          const SizedBox(height: 16),
          TextButton(
            onPressed: () => setState(() { esRegistro = !esRegistro; error = null; aviso = null; }),
            child: Text(
              esRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Créala gratis',
              style: const TextStyle(color: kStone400),
            ),
          ),
        ],
      ),
    );
  }
}
