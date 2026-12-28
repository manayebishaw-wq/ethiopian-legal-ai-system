import 'package:dio/dio.dart';
import '../config/app_config.dart';
import '../../services/auth_service.dart';

Dio createDioClient(AuthStorage storage) {
  final dio = Dio(
    BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: const Duration(seconds: 20),
      receiveTimeout: const Duration(seconds: 45),
      headers: {'Content-Type': 'application/json'},
    ),
  );

  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await storage.getAccessToken();
        if (token != null && token.isNotEmpty) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (err, handler) async {
        if (err.response?.statusCode == 401 &&
            !err.requestOptions.path.contains('/api/v1/auth/') &&
            err.requestOptions.extra['retried'] != true) {
          final refresh = await storage.getRefreshToken();
          if (refresh != null && refresh.isNotEmpty) {
            try {
              final refreshRes = await Dio(
                BaseOptions(baseUrl: AppConfig.apiBaseUrl),
              ).post('/api/v1/auth/refresh', data: {'refresh_token': refresh});
              if (refreshRes.statusCode == 200) {
                final data = refreshRes.data as Map<String, dynamic>;
                await storage.saveSession(
                  accessToken: data['access_token'] as String,
                  refreshToken: data['refresh_token'] as String?,
                  email: data['email'] as String? ?? '',
                  role: data['role'] as String? ?? 'user',
                  fullName: data['full_name'] as String? ?? '',
                );
                err.requestOptions.extra['retried'] = true;
                err.requestOptions.headers['Authorization'] = 'Bearer ${data['access_token']}';
                final cloned = await dio.fetch(err.requestOptions);
                return handler.resolve(cloned);
              }
            } catch (_) {
              await storage.clearSession();
            }
          }
        }
        handler.next(err);
      },
    ),
  );

  return dio;
}
