import '../theme/app_colors.dart';
import 'package:flutter/material.dart';

enum BPStatus {
  low,
  normal,
  elevated,
  highStage1,
  highStage2,
  crisis,
  unknown,
}

class BPClassification {
  final BPStatus status;
  final String label;
  final String shortLabel;
  final Color color;
  final String description;
  final String recommendation;

  const BPClassification({
    required this.status,
    required this.label,
    required this.shortLabel,
    required this.color,
    required this.description,
    required this.recommendation,
  });
}

class BPClassifier {
  BPClassifier._();

  static BPClassification classify(int systolic, int diastolic) {
    // Crisis / Hypertensive Crisis
    if (systolic > 180 || diastolic > 120) {
      return const BPClassification(
        status: BPStatus.crisis,
        label: 'Hypertensive Crisis',
        shortLabel: 'Crisis',
        color: AppColors.bpCrisis,
        description: 'Blood pressure is dangerously high. Seek emergency medical care immediately.',
        recommendation: 'CALL 112 IMMEDIATELY. Do not drive yourself to the hospital.',
      );
    }

    // High Stage 2
    if (systolic >= 140 || diastolic >= 90) {
      return const BPClassification(
        status: BPStatus.highStage2,
        label: 'High Blood Pressure Stage 2',
        shortLabel: 'High Stage 2',
        color: AppColors.bpHighStage2,
        description: 'Blood pressure is very high. Medication and lifestyle changes are needed.',
        recommendation: 'Consult your doctor promptly. Medication is likely needed.',
      );
    }

    // High Stage 1
    if (systolic >= 130 || diastolic >= 80) {
      return const BPClassification(
        status: BPStatus.highStage1,
        label: 'High Blood Pressure Stage 1',
        shortLabel: 'High Stage 1',
        color: AppColors.bpHighStage1,
        description: 'Blood pressure is high. Lifestyle changes and monitoring recommended.',
        recommendation: 'Reduce sodium intake, exercise regularly, and monitor closely.',
      );
    }

    // Elevated
    if (systolic >= 120 && diastolic < 80) {
      return const BPClassification(
        status: BPStatus.elevated,
        label: 'Elevated Blood Pressure',
        shortLabel: 'Elevated',
        color: AppColors.bpElevated,
        description: 'Blood pressure is slightly above normal. Lifestyle changes can help.',
        recommendation: 'Exercise, reduce salt, limit alcohol, and avoid smoking.',
      );
    }

    // Low (Hypotension)
    if (systolic < 90 || diastolic < 60) {
      return const BPClassification(
        status: BPStatus.low,
        label: 'Low Blood Pressure',
        shortLabel: 'Low',
        color: AppColors.bpLow,
        description: 'Blood pressure is below normal. May cause dizziness or fainting.',
        recommendation: 'Stay hydrated, eat small meals, and consult your doctor if symptomatic.',
      );
    }

    // Normal
    return const BPClassification(
      status: BPStatus.normal,
      label: 'Normal Blood Pressure',
      shortLabel: 'Normal',
      color: AppColors.bpNormal,
      description: 'Blood pressure is in the healthy range. Keep up the good work!',
      recommendation: 'Maintain healthy lifestyle: exercise, balanced diet, manage stress.',
    );
  }

  static Color getStatusColor(BPStatus status) {
    switch (status) {
      case BPStatus.normal:
        return AppColors.bpNormal;
      case BPStatus.elevated:
        return AppColors.bpElevated;
      case BPStatus.highStage1:
        return AppColors.bpHighStage1;
      case BPStatus.highStage2:
        return AppColors.bpHighStage2;
      case BPStatus.crisis:
        return AppColors.bpCrisis;
      case BPStatus.low:
        return AppColors.bpLow;
      case BPStatus.unknown:
        return AppColors.textMuted;
    }
  }

  static String getPulseStatus(int pulse) {
    if (pulse < 60) return 'Low (Bradycardia)';
    if (pulse > 100) return 'High (Tachycardia)';
    return 'Normal';
  }

  static Color getPulseColor(int pulse) {
    if (pulse < 60 || pulse > 100) return AppColors.bpElevated;
    return AppColors.bpNormal;
  }

  static bool isCritical(int systolic, int diastolic) {
    return systolic > 180 || diastolic > 120;
  }

  static int calculateHealthScore(List<Map<String, int>> readings) {
    if (readings.isEmpty) return 0;

    int totalScore = 0;
    for (final reading in readings) {
      final sys = reading['systolic'] ?? 0;
      final dia = reading['diastolic'] ?? 0;
      final classification = classify(sys, dia);

      switch (classification.status) {
        case BPStatus.normal:
          totalScore += 100;
          break;
        case BPStatus.elevated:
          totalScore += 75;
          break;
        case BPStatus.highStage1:
          totalScore += 50;
          break;
        case BPStatus.highStage2:
          totalScore += 25;
          break;
        case BPStatus.crisis:
          totalScore += 0;
          break;
        case BPStatus.low:
          totalScore += 60;
          break;
        case BPStatus.unknown:
          totalScore += 50;
          break;
      }
    }

    return (totalScore / readings.length).round().clamp(0, 100);
  }
}
