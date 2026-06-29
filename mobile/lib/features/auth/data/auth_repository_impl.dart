import 'dart:async';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';
import '../../domain/entities/user_entity.dart';
import '../../domain/repositories/auth_repository.dart';
import '../../../../core/constants/app_constants.dart';

class AuthRepositoryImpl implements AuthRepository {
  final _authController = StreamController<UserEntity?>.broadcast();
  UserEntity? _currentUser;

  @override
  Stream<UserEntity?> get authStateStream => _authController.stream;

  @override
  Future<UserEntity> login(String email, String password) async {
    // Simulate API call
    await Future.delayed(const Duration(seconds: 1));

    // Mock authentication - in production, call real API
    if (email.isNotEmpty && password.length >= 8) {
      final user = UserEntity(
        id: const Uuid().v4(),
        name: email.split('@')[0].replaceAll('.', ' '),
        email: email,
        createdAt: DateTime.now(),
      );

      await _saveUser(user, 'mock_token_${user.id}');
      _currentUser = user;
      _authController.add(user);
      return user;
    }

    throw Exception('Invalid email or password');
  }

  @override
  Future<UserEntity> register(String name, String email, String password) async {
    await Future.delayed(const Duration(seconds: 1));

    final user = UserEntity(
      id: const Uuid().v4(),
      name: name,
      email: email,
      createdAt: DateTime.now(),
    );

    await _saveUser(user, 'mock_token_${user.id}');
    _currentUser = user;
    _authController.add(user);
    return user;
  }

  @override
  Future<UserEntity> loginWithGoogle() async {
    await Future.delayed(const Duration(seconds: 1));

    final user = UserEntity(
      id: const Uuid().v4(),
      name: 'Google User',
      email: 'user@gmail.com',
      createdAt: DateTime.now(),
    );

    await _saveUser(user, 'google_token_${user.id}');
    _currentUser = user;
    _authController.add(user);
    return user;
  }

  @override
  Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(AppConstants.keyAuthToken);
    await prefs.remove(AppConstants.keyUserId);
    await prefs.remove(AppConstants.keyUserName);
    await prefs.remove(AppConstants.keyUserEmail);
    await prefs.remove(AppConstants.keyIsGuest);
    _currentUser = null;
    _authController.add(null);
  }

  @override
  Future<void> forgotPassword(String email) async {
    await Future.delayed(const Duration(seconds: 1));
    // In production, call API
  }

  @override
  Future<UserEntity?> getCurrentUser() async {
    if (_currentUser != null) return _currentUser;

    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(AppConstants.keyAuthToken);
    final id = prefs.getString(AppConstants.keyUserId);
    final name = prefs.getString(AppConstants.keyUserName);
    final email = prefs.getString(AppConstants.keyUserEmail);
    final isGuest = prefs.getBool(AppConstants.keyIsGuest) ?? false;

    if (isGuest) {
      _currentUser = UserEntity.guest;
      return _currentUser;
    }

    if (token != null && id != null && name != null && email != null) {
      _currentUser = UserEntity(
        id: id,
        name: name,
        email: email,
        createdAt: DateTime.now(),
      );
      return _currentUser;
    }

    return null;
  }

  @override
  Future<bool> isAuthenticated() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString(AppConstants.keyAuthToken);
    final isGuest = prefs.getBool(AppConstants.keyIsGuest) ?? false;
    return token != null || isGuest;
  }

  Future<void> _saveUser(UserEntity user, String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(AppConstants.keyAuthToken, token);
    await prefs.setString(AppConstants.keyUserId, user.id);
    await prefs.setString(AppConstants.keyUserName, user.name);
    await prefs.setString(AppConstants.keyUserEmail, user.email);
    await prefs.setBool(AppConstants.keyIsGuest, false);
  }

  Future<void> loginAsGuest() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(AppConstants.keyIsGuest, true);
    _currentUser = UserEntity.guest;
    _authController.add(_currentUser);
  }

  void dispose() {
    _authController.close();
  }
}
