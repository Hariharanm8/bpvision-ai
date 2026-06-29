import 'package:flutter/material.dart';
import '../utils/bp_classifier.dart';
import '../theme/app_colors.dart';

class BPStatusBadge extends StatelessWidget {
  final BPStatus status;
  final String? label;
  final bool large;

  const BPStatusBadge({
    super.key,
    required this.status,
    this.label,
    this.large = false,
  });

  @override
  Widget build(BuildContext context) {
    final classification = _getClassification();
    final badgeLabel = label ?? classification.shortLabel;

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: large ? 16 : 12,
        vertical: large ? 8 : 5,
      ),
      decoration: BoxDecoration(
        color: classification.color.withOpacity(0.15),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: classification.color.withOpacity(0.5),
          width: 1.5,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: large ? 10 : 8,
            height: large ? 10 : 8,
            decoration: BoxDecoration(
              color: classification.color,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: classification.color.withOpacity(0.5),
                  blurRadius: 4,
                  spreadRadius: 1,
                ),
              ],
            ),
          ),
          SizedBox(width: large ? 8 : 6),
          Text(
            badgeLabel,
            style: TextStyle(
              color: classification.color,
              fontSize: large ? 16 : 13,
              fontWeight: FontWeight.w600,
              letterSpacing: 0.3,
            ),
          ),
        ],
      ),
    );
  }

  _BadgeData _getClassification() {
    switch (status) {
      case BPStatus.normal:
        return _BadgeData('Normal', AppColors.bpNormal);
      case BPStatus.elevated:
        return _BadgeData('Elevated', AppColors.bpElevated);
      case BPStatus.highStage1:
        return _BadgeData('High Stage 1', AppColors.bpHighStage1);
      case BPStatus.highStage2:
        return _BadgeData('High Stage 2', AppColors.bpHighStage2);
      case BPStatus.crisis:
        return _BadgeData('Crisis', AppColors.bpCrisis);
      case BPStatus.low:
        return _BadgeData('Low', AppColors.bpLow);
      case BPStatus.unknown:
        return _BadgeData('Unknown', AppColors.textMuted);
    }
  }
}

class _BadgeData {
  final String shortLabel;
  final Color color;
  _BadgeData(this.shortLabel, this.color);
}
