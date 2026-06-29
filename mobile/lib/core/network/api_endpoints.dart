class ApiEndpoints {
  ApiEndpoints._();

  // Base URL - update with actual backend URL
  static const String baseUrl = 'http://localhost:8000/api/v1';

  // Auth endpoints
  static const String login = '/auth/login';
  static const String register = '/auth/register';
  static const String logout = '/auth/logout';
  static const String refreshToken = '/auth/refresh';
  static const String forgotPassword = '/auth/forgot-password';
  static const String resetPassword = '/auth/reset-password';
  static const String googleAuth = '/auth/google';
  static const String userProfile = '/auth/profile';

  // BP Readings endpoints
  static const String readings = '/readings';
  static const String readingById = '/readings/{id}';
  static const String latestReading = '/readings/latest';
  static const String readingsHistory = '/readings/history';
  static const String readingStats = '/readings/stats';
  static const String captureFromImage = '/readings/capture';
  static const String readingsByDateRange = '/readings/range';

  // Analytics endpoints
  static const String analytics = '/analytics';
  static const String analyticsWeekly = '/analytics/weekly';
  static const String analyticsMonthly = '/analytics/monthly';
  static const String analyticsTrends = '/analytics/trends';
  static const String analyticsReport = '/analytics/report';
  static const String healthScore = '/analytics/health-score';

  // Medications endpoints
  static const String medications = '/medications';
  static const String medicationById = '/medications/{id}';
  static const String medicationReminders = '/medications/reminders';
  static const String medicationAdherence = '/medications/adherence';

  // AI Chat endpoint
  static const String aiChat = '/ai/chat';
  static const String aiInsights = '/ai/insights';
  static const String aiAnalyze = '/ai/analyze';

  // Lifestyle endpoints
  static const String lifestyle = '/lifestyle';
  static const String lifestyleLog = '/lifestyle/log';

  // Reports
  static const String generateReport = '/reports/generate';
  static const String downloadReport = '/reports/download/{id}';

  // Emergency
  static const String emergencyContacts = '/emergency/contacts';
  static const String nearbyHospitals = '/emergency/hospitals';
  static const String triggerAlert = '/emergency/alert';
}
