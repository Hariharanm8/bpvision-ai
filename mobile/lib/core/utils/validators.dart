class AppValidators {
  AppValidators._();

  static String? validateEmail(String? value) {
    if (value == null || value.isEmpty) {
      return 'Email address is required';
    }
    final emailRegex = RegExp(
      r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$',
    );
    if (!emailRegex.hasMatch(value.trim())) {
      return 'Please enter a valid email address';
    }
    return null;
  }

  static String? validatePassword(String? value) {
    if (value == null || value.isEmpty) {
      return 'Password is required';
    }
    if (value.length < 8) {
      return 'Password must be at least 8 characters';
    }
    return null;
  }

  static String? validateConfirmPassword(String? value, String password) {
    if (value == null || value.isEmpty) {
      return 'Please confirm your password';
    }
    if (value != password) {
      return 'Passwords do not match';
    }
    return null;
  }

  static String? validateName(String? value) {
    if (value == null || value.isEmpty) {
      return 'Name is required';
    }
    if (value.trim().length < 2) {
      return 'Name must be at least 2 characters';
    }
    return null;
  }

  static String? validateSystolic(String? value) {
    if (value == null || value.isEmpty) {
      return 'Systolic pressure is required';
    }
    final num = int.tryParse(value);
    if (num == null) {
      return 'Please enter a valid number';
    }
    if (num < 50 || num > 300) {
      return 'Systolic must be between 50 and 300';
    }
    return null;
  }

  static String? validateDiastolic(String? value) {
    if (value == null || value.isEmpty) {
      return 'Diastolic pressure is required';
    }
    final num = int.tryParse(value);
    if (num == null) {
      return 'Please enter a valid number';
    }
    if (num < 30 || num > 200) {
      return 'Diastolic must be between 30 and 200';
    }
    return null;
  }

  static String? validatePulse(String? value) {
    if (value == null || value.isEmpty) {
      return 'Pulse rate is required';
    }
    final num = int.tryParse(value);
    if (num == null) {
      return 'Please enter a valid number';
    }
    if (num < 20 || num > 300) {
      return 'Pulse must be between 20 and 300';
    }
    return null;
  }

  static String? validateRequired(String? value, String fieldName) {
    if (value == null || value.trim().isEmpty) {
      return '$fieldName is required';
    }
    return null;
  }

  static String? validatePhone(String? value) {
    if (value == null || value.isEmpty) {
      return null; // Phone is optional
    }
    final phoneRegex = RegExp(r'^\+?[\d\s\-()]{7,15}$');
    if (!phoneRegex.hasMatch(value.trim())) {
      return 'Please enter a valid phone number';
    }
    return null;
  }
}
