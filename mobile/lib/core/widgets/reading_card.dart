import 'package:flutter/material.dart';
import '../theme/app_colors.dart';
import '../utils/bp_classifier.dart';
import '../utils/date_utils.dart';
import 'bp_status_badge.dart';

class ReadingCard extends StatelessWidget {
  final int systolic;
  final int diastolic;
  final int pulse;
  final DateTime recordedAt;
  final BPClassification classification;
  final bool showActions;
  final VoidCallback? onDelete;
  final VoidCallback? onShare;

  const ReadingCard({
    super.key,
    required this.systolic,
    required this.diastolic,
    required this.pulse,
    required this.recordedAt,
    required this.classification,
    this.showActions = false,
    this.onDelete,
    this.onShare,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            classification.color.withOpacity(0.15),
            AppColors.card,
          ],
        ),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: classification.color.withOpacity(0.3),
          width: 1.5,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header row
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                BPStatusBadge(status: classification.status, large: true),
                Text(
                  AppDateUtils.formatDateTime(recordedAt),
                  style: Theme.of(context).textTheme.bodySmall,
                ),
              ],
            ),
            const SizedBox(height: 20),

            // Main readings
            Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                // SYS
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Text(
                        '$systolic',
                        style: TextStyle(
                          fontSize: 64,
                          fontWeight: FontWeight.w800,
                          color: classification.color,
                          height: 1,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'SYS',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textSecondary,
                          letterSpacing: 2,
                        ),
                      ),
                    ],
                  ),
                ),

                // Divider
                Padding(
                  padding: const EdgeInsets.only(bottom: 28),
                  child: Text(
                    '/',
                    style: TextStyle(
                      fontSize: 40,
                      color: AppColors.textMuted,
                      fontWeight: FontWeight.w300,
                    ),
                  ),
                ),

                // DIA
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Text(
                        '$diastolic',
                        style: TextStyle(
                          fontSize: 52,
                          fontWeight: FontWeight.w700,
                          color: AppColors.textPrimary,
                          height: 1.1,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'DIA',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textSecondary,
                          letterSpacing: 2,
                        ),
                      ),
                    ],
                  ),
                ),

                // Pulse
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            '$pulse',
                            style: const TextStyle(
                              fontSize: 40,
                              fontWeight: FontWeight.w700,
                              color: AppColors.textPrimary,
                              height: 1.2,
                            ),
                          ),
                          const Padding(
                            padding: EdgeInsets.only(bottom: 6),
                            child: Icon(Icons.favorite,
                                color: Color(0xFFEF4444), size: 18),
                          ),
                        ],
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'PULSE',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                          color: AppColors.textSecondary,
                          letterSpacing: 2,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),

            // Unit label
            Center(
              child: Text(
                'mmHg',
                style: TextStyle(
                  fontSize: 13,
                  color: AppColors.textMuted,
                  letterSpacing: 1,
                ),
              ),
            ),

            if (showActions) ...[
              const SizedBox(height: 16),
              const Divider(color: AppColors.divider),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  if (onShare != null)
                    IconButton(
                      onPressed: onShare,
                      icon: const Icon(Icons.share_outlined),
                      color: AppColors.primary,
                      iconSize: 22,
                    ),
                  if (onDelete != null)
                    IconButton(
                      onPressed: onDelete,
                      icon: const Icon(Icons.delete_outline),
                      color: AppColors.error,
                      iconSize: 22,
                    ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
