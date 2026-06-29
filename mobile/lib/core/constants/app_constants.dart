class AppConstants {
  AppConstants._();

  // App info
  static const String appName = 'BPVision AI';
  static const String appVersion = '1.0.0';
  static const String appTagline = 'Your Personal Blood Pressure Companion';

  // Storage keys
  static const String keyAuthToken = 'auth_token';
  static const String keyUserId = 'user_id';
  static const String keyUserName = 'user_name';
  static const String keyUserEmail = 'user_email';
  static const String keyIsGuest = 'is_guest';
  static const String keyOnboardingDone = 'onboarding_done';
  static const String keyNotificationsEnabled = 'notifications_enabled';
  static const String keyMedicationReminders = 'medication_reminders';
  static const String keyLastSyncTime = 'last_sync_time';

  // Hive box names
  static const String boxReadings = 'readings_box';
  static const String boxMedications = 'medications_box';
  static const String boxUser = 'user_box';
  static const String boxSettings = 'settings_box';

  // BP thresholds (mmHg)
  static const int normalSystolicMax = 119;
  static const int normalDiastolicMax = 79;
  static const int elevatedSystolicMax = 129;
  static const int highStage1SystolicMax = 139;
  static const int highStage1DiastolicMax = 89;
  static const int crisisSystolicMin = 180;
  static const int crisisDiastolicMin = 121;
  static const int lowSystolicMax = 89;
  static const int lowDiastolicMax = 59;

  // Pulse thresholds
  static const int pulseLowMin = 40;
  static const int pulseNormalMin = 60;
  static const int pulseNormalMax = 100;
  static const int pulseHighMax = 150;

  // Animation durations
  static const Duration animationFast = Duration(milliseconds: 200);
  static const Duration animationNormal = Duration(milliseconds: 350);
  static const Duration animationSlow = Duration(milliseconds: 600);

  // Emergency contacts
  static const String emergencyNumber = '112';
  static const String alternateEmergencyNumber = '911';

  // API timeout
  static const Duration apiTimeout = Duration(seconds: 30);

  // Chart colors
  static const List<String> bpStatusLabels = [
    'Normal',
    'Elevated',
    'High Stage 1',
    'High Stage 2',
    'Crisis',
    'Low',
  ];
}
