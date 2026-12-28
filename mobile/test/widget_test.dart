import 'package:dio/dio.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mizan_mobile/main.dart';
import 'package:mizan_mobile/models/billing.dart';
import 'package:mizan_mobile/models/court_case.dart';
import 'package:mizan_mobile/models/document.dart';
import 'package:mizan_mobile/models/filters.dart';
import 'package:mizan_mobile/providers/app_providers.dart';
import 'package:mizan_mobile/services/api_service.dart';
import 'package:mizan_mobile/services/auth_service.dart';

class _FakeAuthStorage implements AuthStorage {
  String _locale = 'en';
  String _theme = 'light';

  @override
  Future<void> clearSession() async {}

  @override
  Future<String?> getAccessToken() async => null;

  @override
  Future<String?> getRefreshToken() async => null;

  @override
  Future<Map<String, String?>> readSession() async => {
        'access_token': null,
        'refresh_token': null,
        'email': null,
        'role': null,
        'full_name': null,
        'locale': _locale,
        'theme': _theme,
      };

  @override
  Future<void> saveLocale(String locale) async {
    _locale = locale;
  }

  @override
  Future<void> saveTheme(String theme) async {
    _theme = theme;
  }

  @override
  Future<void> saveSession({
    required String accessToken,
    String? refreshToken,
    required String email,
    required String role,
    required String fullName,
  }) async {}
}

class _FakeApiService extends ApiService {
  _FakeApiService() : super(Dio());

  @override
  Future<AppMeta> fetchMeta() async => const AppMeta(
        documentTypes: ['proclamation'],
        institutions: ['House of Peoples Representatives'],
        years: [2024],
        languages: ['en', 'am'],
        totalPublishedDocuments: 4,
        totalCourtCases: 0,
        totalIndexedPassages: 17,
      );

  @override
  Future<List<LegalDocument>> fetchDocuments({
    int page = 1,
    int pageSize = 20,
    String? query,
    String? documentType,
    String? category,
    String? language,
    String? institution,
    String? volume,
    String? sort,
  }) async =>
      const [];

  @override
  Future<CaseListResult> searchCases({
    String query = '',
    String? courtLevel,
    String? volumeNumber,
    String? language,
  }) async =>
      const CaseListResult(
        items: [],
        total: 0,
        collectionPopulated: false,
        notice: 'No court cases imported.',
      );

  @override
  Future<List<Map<String, dynamic>>> fetchBookmarks() async => const [];

  @override
  Future<List<Map<String, dynamic>>> fetchHistory() async => const [];

  @override
  Future<List<SubscriptionPlanModel>> fetchPlans() async => const [
        SubscriptionPlanModel(
          id: 'plan-free',
          code: 'free',
          nameEn: 'Free',
          nameAm: 'ነፃ',
          taglineEn: 'Basic search',
          taglineAm: 'መሠረታዊ',
          tierRank: 0,
          billingType: 'freemium',
          priceEtbMonthly: 0,
          priceEtbYearly: 0,
          priceUsdMonthly: 0,
          priceUsdYearly: 0,
          maxSeats: 1,
          aiQuestionsLimit: 5,
          searchLimit: 30,
          voiceSearchLimit: 0,
          docAnalysisLimit: 0,
          features: {'basic_search': true, 'advanced_search': false},
        ),
        SubscriptionPlanModel(
          id: 'plan-premium',
          code: 'premium',
          nameEn: 'Premium',
          nameAm: 'ፕሪሚየም',
          taglineEn: 'Advanced AI search and voice',
          taglineAm: 'የላቀ AI',
          tierRank: 1,
          billingType: 'individual_saas',
          priceEtbMonthly: 490,
          priceEtbYearly: 4900,
          priceUsdMonthly: 9,
          priceUsdYearly: 90,
          maxSeats: 1,
          aiQuestionsLimit: 250,
          searchLimit: 500,
          voiceSearchLimit: 60,
          docAnalysisLimit: 50,
          features: {'basic_search': true, 'advanced_search': true, 'voice_search': true},
          isPopular: true,
        ),
      ];
}

void main() {
  testWidgets('MizanApp renders the Material 3 navigation shell', (WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authStorageProvider.overrideWithValue(_FakeAuthStorage()),
          apiServiceProvider.overrideWithValue(_FakeApiService()),
        ],
        child: const MizanApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.byType(MaterialApp), findsOneWidget);
    expect(find.byType(NavigationBar), findsOneWidget);
    expect(find.byType(Scaffold), findsWidgets);
    expect(find.byIcon(Icons.search), findsWidgets);
    expect(find.byIcon(Icons.library_books), findsOneWidget);
    expect(find.byIcon(Icons.auto_awesome), findsWidgets);
    expect(find.byIcon(Icons.gavel), findsWidgets);

    // Toggle dark mode from AppBar
    expect(find.byIcon(Icons.dark_mode), findsOneWidget);
    await tester.tap(find.byIcon(Icons.dark_mode));
    await tester.pumpAndSettle();
    expect(find.byIcon(Icons.light_mode), findsOneWidget);

    // Toggle Amharic / English localization from AppBar
    expect(find.text('አማ'), findsOneWidget);
    await tester.tap(find.text('አማ'));
    await tester.pumpAndSettle();
    expect(find.text('EN'), findsOneWidget);

    // Switch to Documents tab
    await tester.tap(find.byIcon(Icons.library_books));
    await tester.pumpAndSettle();

    // Open Plans & Pricing screen from AppBar
    expect(find.byIcon(Icons.workspace_premium), findsOneWidget);
    await tester.tap(find.byIcon(Icons.workspace_premium));
    await tester.pumpAndSettle();
    expect(find.text('Select Free'), findsOneWidget);
    expect(find.text('Select Premium'), findsOneWidget);
  });
}
