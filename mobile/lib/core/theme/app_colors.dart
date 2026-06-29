import 'package:flutter/material.dart';

class AppColors {
  // Background colors
  static const Color background = Color(0xFF0A1628);
  static const Color surface = Color(0xFF0F2040);
  static const Color card = Color(0xFF162847);
  static const Color cardElevated = Color(0xFF1E3558);

  // Primary brand colors
  static const Color primary = Color(0xFF3B82F6);
  static const Color primaryLight = Color(0xFF60A5FA);
  static const Color primaryDark = Color(0xFF2563EB);

  // Status colors - BP classification
  static const Color bpNormal = Color(0xFF10B981);      // Normal: <120/80
  static const Color bpElevated = Color(0xFFF59E0B);    // Elevated: 120-129/<80
  static const Color bpHighStage1 = Color(0xFFF97316);  // High Stage 1: 130-139/80-89
  static const Color bpHighStage2 = Color(0xFFEF4444);  // High Stage 2: >=140/>=90
  static const Color bpCrisis = Color(0xFF7C3AED);      // Crisis: >180/>120
  static const Color bpLow = Color(0xFF06B6D4);         // Low: <90/60

  // Text colors
  static const Color textPrimary = Color(0xFFE2E8F0);
  static const Color textSecondary = Color(0xFF94A3B8);
  static const Color textMuted = Color(0xFF64748B);
  static const Color textOnPrimary = Color(0xFFFFFFFF);

  // Border and divider colors
  static const Color border = Color(0xFF1E3A5F);
  static const Color divider = Color(0xFF1E3558);

  // Semantic colors
  static const Color success = Color(0xFF10B981);
  static const Color warning = Color(0xFFF59E0B);
  static const Color error = Color(0xFFEF4444);
  static const Color info = Color(0xFF3B82F6);

  // Emergency
  static const Color emergency = Color(0xFFDC2626);
  static const Color emergencyLight = Color(0xFFFEE2E2);

  // Gradient colors
  static const List<Color> primaryGradient = [
    Color(0xFF3B82F6),
    Color(0xFF1D4ED8),
  ];

  static const List<Color> healthyGradient = [
    Color(0xFF10B981),
    Color(0xFF059669),
  ];

  static const List<Color> warningGradient = [
    Color(0xFFF59E0B),
    Color(0xFFD97706),
  ];

  static const List<Color> dangerGradient = [
    Color(0xFFEF4444),
    Color(0xFFDC2626),
  ];
}
