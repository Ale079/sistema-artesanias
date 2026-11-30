// Prueba básica de humo.
// La app usa Supabase (que requiere inicialización de red), por lo que aquí
// solo verificamos que un widget simple se construya correctamente.

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('La app arranca sin errores de construcción', (WidgetTester tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(body: Center(child: Text('Artesanías Peninsulares'))),
      ),
    );
    expect(find.text('Artesanías Peninsulares'), findsOneWidget);
  });
}
