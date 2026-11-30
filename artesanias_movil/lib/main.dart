import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'config.dart';
import 'theme.dart';
import 'screens/catalogo_screen.dart';

Future<void> main() async {
  // Necesario antes de usar plugins como Supabase.
  WidgetsFlutterBinding.ensureInitialized();

  // Conecta con el MISMO Supabase de la app web.
  await Supabase.initialize(
    url: SupabaseConfig.url,
    // La clave es del tipo nuevo (sb_publishable_...), por eso publishableKey.
    publishableKey: SupabaseConfig.anonKey,
  );

  runApp(const MiApp());
}

class MiApp extends StatelessWidget {
  const MiApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Artesanías Peninsulares',
      debugShowCheckedModeBanner: false,
      theme: appTheme,
      home: const CatalogoScreen(),
    );
  }
}
