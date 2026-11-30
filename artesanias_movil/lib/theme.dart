import 'package:flutter/material.dart';

// Paleta (igual que la web): naranja terracota sobre tonos "stone" oscuros.
const Color kNaranja = Color(0xFFEA580C); // orange-600
const Color kStone900 = Color(0xFF1C1917);
const Color kStone800 = Color(0xFF292524);
const Color kStone700 = Color(0xFF44403C);
const Color kStone400 = Color(0xFFA8A29E);

final ThemeData appTheme = ThemeData(
  useMaterial3: true,
  brightness: Brightness.dark,
  scaffoldBackgroundColor: kStone900,
  colorScheme: ColorScheme.fromSeed(
    seedColor: kNaranja,
    brightness: Brightness.dark,
    surface: kStone800,
  ),
  appBarTheme: const AppBarTheme(
    backgroundColor: kStone900,
    elevation: 0,
    centerTitle: false,
  ),
  cardTheme: const CardThemeData(
    color: kStone800,
    elevation: 0,
  ),
);
