import 'dart:io';
import 'package:dio/dio.dart';
import '../core/config/app_config.dart';
import '../models/assistant.dart';
import '../models/billing.dart';
import '../models/court_case.dart';
import '../models/document.dart';
import '../models/filters.dart';
import '../models/search_hit.dart';

class ApiException implements Exception {
  final int statusCode;
  final String message;
  final String? code;
  final String? requiredPlan;
  final String? currentPlan;
  final bool quotaExceeded;

  const ApiException(
    this.statusCode,
    this.message, {
    this.code,
    this.requiredPlan,
    this.currentPlan,
    this.quotaExceeded = false,
  });

  bool get isUpgradeRequired => statusCode == 402;

  @override
  String toString() => 'ApiException($statusCode): $message';
}

class ApiService {
  final Dio _dio;
  ApiService(this._dio);

  String get baseUrl => AppConfig.apiBaseUrl;
  String fileUrl(String documentId) => '$baseUrl/api/v1/documents/$documentId/file';

  Never _rethrow(DioException e) {
    final code = e.response?.statusCode ?? 0;
    final data = e.response?.data;
    String msg = e.message ?? 'Request failed';
    String? errCode;
    String? requiredPlan;
    String? currentPlan;
    bool quota = false;
    if (data is Map) {
      if (data['detail'] != null) msg = data['detail'].toString();
      errCode = data['code']?.toString();
      requiredPlan = data['required_plan']?.toString();
      currentPlan = data['current_plan']?.toString();
      quota = data['quota_exceeded'] == true;
    }
    throw ApiException(
      code,
      msg,
      code: errCode,
      requiredPlan: requiredPlan,
      currentPlan: currentPlan,
      quotaExceeded: quota,
    );
  }

  Future<Map<String, dynamic>> login(String email, String password) async {
    try {
      final res = await _dio.post('/api/v1/auth/login', data: {'email': email, 'password': password});
      return res.data as Map<String, dynamic>;
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<Map<String, dynamic>> register(String fullName, String email, String password) async {
    try {
      final res = await _dio.post('/api/v1/auth/register', data: {
        'full_name': fullName,
        'email': email,
        'password': password,
      });
      return res.data as Map<String, dynamic>;
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<void> logout(String? refreshToken) async {
    try {
      await _dio.post('/api/v1/auth/logout', data: {'refresh_token': refreshToken});
    } catch (_) {}
  }

  Future<AppMeta> fetchMeta() async {
    try {
      final res = await _dio.get('/api/v1/meta');
      return AppMeta.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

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
  }) async {
    try {
      final res = await _dio.get('/api/v1/documents', queryParameters: {
        'page': page,
        'page_size': pageSize,
        if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
        if (documentType != null && documentType.isNotEmpty) 'document_type': documentType,
        if (category != null && category.isNotEmpty) 'category': category,
        if (language != null && language.isNotEmpty) 'language': language,
        if (institution != null && institution.isNotEmpty) 'institution': institution,
        if (volume != null && volume.isNotEmpty) 'volume': volume,
        if (sort != null && sort.isNotEmpty) 'sort': sort,
      });
      final items = (res.data as Map<String, dynamic>)['items'] as List<dynamic>? ?? [];
      return items.map((e) => LegalDocument.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<DocumentDetail> fetchDocument(String id) async {
    try {
      final res = await _dio.get('/api/v1/documents/$id');
      return DocumentDetail.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<DocumentPageView> fetchDocumentPage(String id, int page) async {
    try {
      final res = await _dio.get('/api/v1/documents/$id/pages/$page');
      return DocumentPageView.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<String> downloadDocumentToTemp(String id, String savePath) async {
    try {
      await _dio.download('/api/v1/documents/$id/file', savePath);
      return savePath;
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<SearchResponse> search(String query, SearchFilters filters, {int page = 1}) async {
    try {
      final res = await _dio.post('/api/v1/search', data: {
        'query': query,
        'page': page,
        'limit': 12,
        ...filters.toJson(),
      });
      return SearchResponse.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<VoiceTranscript> transcribeVoice(File audioFile) async {
    try {
      final ext = audioFile.path.split('.').last.toLowerCase();
      final formData = FormData.fromMap({
        'file': await MultipartFile.fromFile(audioFile.path, filename: 'query.$ext'),
      });
      final res = await _dio.post('/api/v1/search/transcribe', data: formData);
      return VoiceTranscript.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<SearchResponse> voiceSearch(File audioFile, SearchFilters filters) async {
    try {
      final ext = audioFile.path.split('.').last.toLowerCase();
      final formData = FormData.fromMap({
        'file': await MultipartFile.fromFile(audioFile.path, filename: 'query.$ext'),
        ...filters.toJson(),
      });
      final res = await _dio.post('/api/v1/search/voice', data: formData);
      return SearchResponse.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<AssistantAnswer> askAssistant(
    String question, {
    String? conversationId,
    String? language,
    SearchFilters? filters,
  }) async {
    try {
      final res = await _dio.post('/api/v1/assistant/ask', data: {
        'question': question,
        if (conversationId != null) 'conversation_id': conversationId,
        if (language != null) 'language': language,
        if (filters != null && !filters.isEmpty) 'filters': filters.toJson(),
      });
      return AssistantAnswer.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<ConversationSummary>> fetchConversations() async {
    try {
      final res = await _dio.get('/api/v1/assistant/conversations');
      final items = res.data as List<dynamic>? ?? [];
      return items.map((e) => ConversationSummary.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<Map<String, dynamic>> fetchConversationDetail(String id) async {
    try {
      final res = await _dio.get('/api/v1/assistant/conversations/$id');
      return res.data as Map<String, dynamic>;
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<void> deleteConversation(String id) async {
    try {
      await _dio.delete('/api/v1/assistant/conversations/$id');
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<SearchSuggestionItem>> fetchSuggestions(String query) async {
    try {
      final res = await _dio.get('/api/v1/search/suggestions', queryParameters: {'q': query});
      final items = res.data as List<dynamic>? ?? [];
      return items.map((e) => SearchSuggestionItem.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<CaseListResult> searchCases({
    String query = '',
    String? courtLevel,
    String? volumeNumber,
    String? language,
  }) async {
    try {
      final res = await _dio.post('/api/v1/cases/search', data: {
        'query': query,
        if (courtLevel != null && courtLevel.isNotEmpty) 'court_level': courtLevel,
        if (volumeNumber != null && volumeNumber.isNotEmpty) 'volume_number': volumeNumber,
        if (language != null && language.isNotEmpty) 'language': language,
        'page': 1,
        'page_size': 20,
      });
      return CaseListResult.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<CaseDetailModel> fetchCaseDetail(String id) async {
    try {
      final res = await _dio.get('/api/v1/cases/$id');
      return CaseDetailModel.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<SimilarCaseComparison>> fetchSimilarCases(String id) async {
    try {
      final res = await _dio.get('/api/v1/cases/$id/similar');
      final items = res.data as List<dynamic>? ?? [];
      return items.map((e) => SimilarCaseComparison.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<Map<String, dynamic>>> fetchBookmarks() async {
    try {
      final res = await _dio.get('/api/v1/bookmarks');
      return List<Map<String, dynamic>>.from(res.data as List);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<void> addBookmark({String? documentId, String? caseId}) async {
    try {
      await _dio.post('/api/v1/bookmarks', data: {
        if (documentId != null) 'document_id': documentId,
        if (caseId != null) 'case_id': caseId,
      });
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<void> removeBookmark(String bookmarkId) async {
    try {
      await _dio.delete('/api/v1/bookmarks/$bookmarkId');
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<Map<String, dynamic>>> fetchHistory() async {
    try {
      final res = await _dio.get('/api/v1/history');
      return List<Map<String, dynamic>>.from(res.data as List);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<void> clearHistory() async {
    try {
      await _dio.delete('/api/v1/history');
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<Map<String, dynamic>> fetchUserDashboard() async {
    try {
      final res = await _dio.get('/api/v1/users/me/dashboard');
      return res.data as Map<String, dynamic>;
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  // ── Admin Document OCR & Push Workflow ─────────────────────────────────────

  Future<List<LegalDocument>> fetchAdminDocuments({String? status}) async {
    try {
      final res = await _dio.get('/api/v1/admin/documents', queryParameters: {
        if (status != null && status.isNotEmpty) 'status': status,
      });
      final items = res.data as List<dynamic>? ?? [];
      return items.map((e) => LegalDocument.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<DocumentDetail> uploadDocumentForOcr({
    required File file,
    String? title,
    String? proclamationNumber,
    String? volumeNumber,
    String? documentType,
    String? language,
    bool publish = false,
  }) async {
    try {
      final name = file.path.split(Platform.pathSeparator).last;
      final form = FormData.fromMap({
        'file': await MultipartFile.fromFile(file.path, filename: name),
        if (title != null && title.trim().isNotEmpty) 'title': title.trim(),
        if (proclamationNumber != null && proclamationNumber.trim().isNotEmpty)
          'proclamation_number': proclamationNumber.trim(),
        if (volumeNumber != null && volumeNumber.trim().isNotEmpty) 'volume_number': volumeNumber.trim(),
        if (documentType != null && documentType.isNotEmpty) 'document_type': documentType,
        if (language != null && language.isNotEmpty) 'language': language,
        'publish': publish.toString(),
      });
      final res = await _dio.post('/api/v1/documents/upload', data: form);
      return DocumentDetail.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<LegalDocument> verifyAndPushDocument(
    String id, {
    String verificationStatus = 'verified',
    bool publish = true,
  }) async {
    try {
      final res = await _dio.patch('/api/v1/admin/documents/$id/verify', data: {
        'verification_status': verificationStatus,
        'publish': publish,
      });
      return LegalDocument.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<LegalDocument> updateDocumentStatus(
    String id, {
    String? title,
    String? repealStatus,
    String? amendmentStatus,
    String? volumeNumber,
  }) async {
    try {
      final res = await _dio.patch('/api/v1/documents/$id', data: {
        if (title != null && title.isNotEmpty) 'title': title,
        if (repealStatus != null && repealStatus.isNotEmpty) 'repeal_status': repealStatus,
        if (amendmentStatus != null && amendmentStatus.isNotEmpty) 'amendment_status': amendmentStatus,
        if (volumeNumber != null) 'volume_number': volumeNumber,
      });
      return LegalDocument.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  // ── Document Analysis, Precedent Comparison, Subscriptions & Orgs ────────

  Future<DocumentAnalysisModel> analyzeDocument(String documentId) async {
    try {
      final res = await _dio.post('/api/v1/documents/$documentId/analyze');
      return DocumentAnalysisModel.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<SimilarCaseComparison>> deepCompareCases(String caseId) async {
    try {
      final res = await _dio.post('/api/v1/cases/$caseId/deep-compare');
      final items = res.data as List<dynamic>? ?? [];
      return items.map((e) => SimilarCaseComparison.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<SubscriptionPlanModel>> fetchPlans() async {
    try {
      final res = await _dio.get('/api/v1/billing/plans');
      final items = res.data as List<dynamic>? ?? [];
      return items.map((e) => SubscriptionPlanModel.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<SubscriptionStatusModel> fetchMySubscription() async {
    try {
      final res = await _dio.get('/api/v1/billing/my-subscription');
      return SubscriptionStatusModel.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<SubscriptionStatusModel> subscribePlan(String planCode, {String billingCycle = 'monthly'}) async {
    try {
      final res = await _dio.post('/api/v1/billing/subscribe', data: {
        'plan_code': planCode,
        'billing_cycle': billingCycle,
        'currency': 'ETB',
      });
      return SubscriptionStatusModel.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<Map<String, dynamic>> startCheckout({
    required String planCode,
    required String provider,
    String billingCycle = 'monthly',
    String currency = 'ETB',
    String? phoneNumber,
    String? organizationName,
    String? licenseDomain,
  }) async {
    try {
      final res = await _dio.post('/api/v1/billing/checkout', data: {
        'plan_code': planCode,
        'provider': provider,
        'billing_cycle': billingCycle,
        'currency': currency,
        if (phoneNumber != null && phoneNumber.isNotEmpty) 'phone_number': phoneNumber,
        if (organizationName != null && organizationName.isNotEmpty) 'organization_name': organizationName,
        if (licenseDomain != null && licenseDomain.isNotEmpty) 'license_domain': licenseDomain,
      });
      return res.data as Map<String, dynamic>;
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<SubscriptionStatusModel> confirmSandboxPayment(String txRef) async {
    try {
      final res = await _dio.post('/api/v1/billing/payments/$txRef/confirm-sandbox');
      return SubscriptionStatusModel.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<SubscriptionStatusModel> cancelSubscription() async {
    try {
      final res = await _dio.post('/api/v1/billing/cancel');
      return SubscriptionStatusModel.fromJson(res.data as Map<String, dynamic>);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<OrganizationModel>> fetchMyOrganizations() async {
    try {
      final res = await _dio.get('/api/v1/organizations/me');
      final items = res.data as List<dynamic>? ?? [];
      return items.map((e) => OrganizationModel.fromJson(e as Map<String, dynamic>)).toList();
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<void> addOrganizationMember(String orgId, String email, String role) async {
    try {
      await _dio.post('/api/v1/organizations/$orgId/members', data: {
        'email': email,
        'member_role': role,
      });
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<Map<String, dynamic>> createOrgApiKey(String orgId, String name) async {
    try {
      final res = await _dio.post('/api/v1/organizations/$orgId/api-keys', data: {'name': name});
      return res.data as Map<String, dynamic>;
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<Map<String, dynamic>>> fetchAdminSubscriptions() async {
    try {
      final res = await _dio.get('/api/v1/admin/subscriptions');
      return List<Map<String, dynamic>>.from(res.data as List);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<List<Map<String, dynamic>>> fetchAdminPayments() async {
    try {
      final res = await _dio.get('/api/v1/admin/payments');
      return List<Map<String, dynamic>>.from(res.data as List);
    } on DioException catch (e) {
      _rethrow(e);
    }
  }

  Future<void> approveAdminPayment(String paymentId) async {
    try {
      await _dio.patch('/api/v1/admin/payments/$paymentId', data: {'status': 'paid', 'admin_notes': 'Approved via Mobile'});
    } on DioException catch (e) {
      _rethrow(e);
    }
  }
}
