import 'package:material_ui/material_ui.dart';

/// Navy Blue, White, Gold & Teal Legal Design System
class AppColors {
  static const navyDeep = Color(0xFF071426);
  static const navy = Color(0xFF0B1F3A);
  static const navyMid = Color(0xFF14325C);
  static const gold = Color(0xFFC2933B);
  static const goldBright = Color(0xFFDFB864);
  static const teal = Color(0xFF0E7C7B);

  static const surfaceLight = Color(0xFFFFFFFF);
  static const paperLight = Color(0xFFF5F7FB);
  static const borderLight = Color(0xFFE2E8F0);

  static const bgDark = Color(0xFF070F1C);
  static const bgDarker = Color(0xFF040914);
  static const bgCard = Color(0xFF0E192B);

  static const textPrimary = Color(0xFF0B1F3A);
  static const textSecondary = Color(0xFF475569);
  static const textLight = Color(0xFFF8FAFC);

  static const success = Color(0xFF15803D);
  static const warning = Color(0xFFD97706);
  static const error = Color(0xFFB91C1C);

  // Legacy aliases preserved for backward compatibility
  static const primaryBlue = navyMid;
  static const primaryPurple = teal;
  static const accentCyan = teal;
  static const accentPink = gold;
  static const glassLight = Color(0x14FFFFFF);
  static const glassBorder = Color(0x26FFFFFF);
  static const glassShadow = Color(0x33000000);
  static const textMuted = Color(0xFF64748B);
  static const ethiopianGreen = Color(0xFF2D8B5A);
  static const ethiopianYellow = goldBright;
  static const ethiopianRed = error;

  static const primaryGradient = LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [navyDeep, navyMid],
  );
}
