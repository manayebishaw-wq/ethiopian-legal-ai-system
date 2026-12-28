import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../core/localization/app_localizations.dart';
import '../core/network/dio_client.dart';
import '../models/filters.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';
import '../services/tts_service.dart';

class AuthState {
  final bool ready;
  final String? email;
  final String? role;
  final String? fullName;
  final bool isLoggedIn;

  const AuthState({
    this.ready = false,
    this.email,
    this.role,
    this.fullName,
    this.isLoggedIn = false,
  });

  bool get isAdmin => role == 'admin' || role == 'super_admin';
}

class AuthNotifier extends StateNotifier<AuthState> {
  final AuthStorage _storage;
  final ApiService _api;

  AuthNotifier(this._storage, this._api) : super(const AuthState()) {
    _restore();
  }

  Future<void> _restore() async {
    final data = await _storage.readSession();
    final token = data['access_token'];
    state = AuthState(
      ready: true,
      email: data['email'],
      role: data['role'],
      fullName: data['full_name'],
      isLoggedIn: token != null && token.isNotEmpty,
    );
  }

  Future<void> login(String email, String password) async {
    final res = await _api.login(email, password);
    await _storage.saveSession(
      accessToken: res['access_token'] as String,
      refreshToken: res['refresh_token'] as String?,
      email: res['email'] as String? ?? email,
      role: res['role'] as String? ?? 'user',
      fullName: res['full_name'] as String? ?? '',
    );
    state = AuthState(
      ready: true,
      email: res['email'] as String? ?? email,
      role: res['role'] as String? ?? 'user',
      fullName: res['full_name'] as String? ?? '',
      isLoggedIn: true,
    );
  }

  Future<void> register(String fullName, String email, String password) async {
    final res = await _api.register(fullName, email, password);
    await _storage.saveSession(
      accessToken: res['access_token'] as String,
      refreshToken: res['refresh_token'] as String?,
      email: res['email'] as String? ?? email,
      role: res['role'] as String? ?? 'user',
      fullName: res['full_name'] as String? ?? fullName,
    );
    state = AuthState(
      ready: true,
      email: res['email'] as String? ?? email,
      role: res['role'] as String? ?? 'user',
      fullName: res['full_name'] as String? ?? fullName,
      isLoggedIn: true,
    );
  }

  Future<void> signOut() async {
    final refresh = await _storage.getRefreshToken();
    await _api.logout(refresh);
    await _storage.clearSession();
    state = const AuthState(ready: true, isLoggedIn: false);
  }
}

class LocaleNotifier extends StateNotifier<String> {
  final AuthStorage _storage;
  LocaleNotifier(this._storage) : super('en') {
    _load();
  }

  Future<void> _load() async {
    final data = await _storage.readSession();
    state = data['locale'] ?? 'en';
  }

  Future<void> setLocale(String locale) async {
    state = locale;
    await _storage.saveLocale(locale);
  }
}

class ThemeNotifier extends StateNotifier<String> {
  final AuthStorage _storage;
  ThemeNotifier(this._storage) : super('light') {
    _load();
  }

  Future<void> _load() async {
    final data = await _storage.readSession();
    state = data['theme'] == 'dark' ? 'dark' : 'light';
  }

  Future<void> toggle() async {
    final next = state == 'dark' ? 'light' : 'dark';
    state = next;
    await _storage.saveTheme(next);
  }
}

final authStorageProvider = Provider<AuthStorage>((ref) => AuthStorage());

final ttsServiceProvider = Provider<TtsService>((ref) => TtsService());

final themeProvider = StateNotifierProvider<ThemeNotifier, String>((ref) {
  return ThemeNotifier(ref.watch(authStorageProvider));
});

final dioProvider = Provider<Dio>((ref) {
  return createDioClient(ref.watch(authStorageProvider));
});

final apiServiceProvider = Provider<ApiService>((ref) {
  return ApiService(ref.watch(dioProvider));
});

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  return AuthNotifier(ref.watch(authStorageProvider), ref.watch(apiServiceProvider));
});

final localeProvider = StateNotifierProvider<LocaleNotifier, String>((ref) {
  return LocaleNotifier(ref.watch(authStorageProvider));
});

final i18nProvider = Provider<AppLocalizations>((ref) {
  return AppLocalizations(ref.watch(localeProvider));
});

final metaProvider = FutureProvider<AppMeta>((ref) async {
  return ref.watch(apiServiceProvider).fetchMeta();
});
