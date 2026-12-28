import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AuthStorage {
  static const _secure = FlutterSecureStorage();
  static const _kAccess = 'mizan_access_token';
  static const _kRefresh = 'mizan_refresh_token';
  static const _kEmail = 'mizan_email';
  static const _kRole = 'mizan_role';
  static const _kName = 'mizan_full_name';
  static const _kLang = 'mizan_locale';
  static const _kTheme = 'mizan_theme';

  Future<Map<String, String?>> readSession() async {
    final access = await _secure.read(key: _kAccess);
    final refresh = await _secure.read(key: _kRefresh);
    final prefs = await SharedPreferences.getInstance();
    return {
      'access_token': access,
      'refresh_token': refresh,
      'email': prefs.getString(_kEmail),
      'role': prefs.getString(_kRole),
      'full_name': prefs.getString(_kName),
      'locale': prefs.getString(_kLang) ?? 'en',
      'theme': prefs.getString(_kTheme) ?? 'light',
    };
  }

  Future<void> saveTheme(String theme) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kTheme, theme);
  }

  Future<void> saveSession({
    required String accessToken,
    String? refreshToken,
    required String email,
    required String role,
    required String fullName,
  }) async {
    await _secure.write(key: _kAccess, value: accessToken);
    if (refreshToken != null && refreshToken.isNotEmpty) {
      await _secure.write(key: _kRefresh, value: refreshToken);
    }
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kEmail, email);
    await prefs.setString(_kRole, role);
    await prefs.setString(_kName, fullName);
  }

  Future<String?> getAccessToken() => _secure.read(key: _kAccess);
  Future<String?> getRefreshToken() => _secure.read(key: _kRefresh);

  Future<void> saveLocale(String locale) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_kLang, locale);
  }

  Future<void> clearSession() async {
    await _secure.delete(key: _kAccess);
    await _secure.delete(key: _kRefresh);
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kEmail);
    await prefs.remove(_kRole);
    await prefs.remove(_kName);
  }
}
