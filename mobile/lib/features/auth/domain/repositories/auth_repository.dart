import '../entities/user_entity.dart';

abstract class AuthRepository {
  Future<UserEntity> login(String email, String password);
  Future<UserEntity> register(String name, String email, String password);
  Future<UserEntity> loginWithGoogle();
  Future<void> logout();
  Future<void> forgotPassword(String email);
  Future<UserEntity?> getCurrentUser();
  Future<bool> isAuthenticated();
  Stream<UserEntity?> get authStateStream;
}
