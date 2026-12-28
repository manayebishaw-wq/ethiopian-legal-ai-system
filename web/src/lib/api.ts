import type {
  AdminDashboardData,
  AnswerResponse,
  ApiKeyCreated,
  ApiKeyItem,
  AssistantAskResponse,
  AuditLogItem,
  BookmarkItem,
  CaseDetail,
  CaseListResponse,
  Category,
  CheckoutResponse,
  Conversation,
  ConversationDetail,
  CourtCase,
  DocumentAnalysis,
  DocumentPageResponse,
  Filters,
  LegalDocument,
  Meta,
  Organization,
  OrganizationMember,
  PageViewResponse,
  PaymentItem,
  Plan,
  ProcessingJob,
  SearchHistoryItem,
  SearchResponse,
  SearchSuggestion,
  SimilarCaseComparison,
  SubscriptionItem,
  SubscriptionStatus,
  SystemConfig,
  UserDashboardData,
  UserProfile,
  VoiceTranscribeResponse,
} from "./types";

export class ApiError extends Error {
  status: number;
  code?: string;
  feature?: string;
  required_plan?: string;
  current_plan?: string;
  quota_exceeded?: boolean;
  limit?: number | null;
  used?: number | null;
  upgrade_url?: string;

  constructor(
    message: string,
    status: number,
    meta?: {
      code?: string;
      feature?: string;
      required_plan?: string;
      current_plan?: string;
      quota_exceeded?: boolean;
      limit?: number | null;
      used?: number | null;
      upgrade_url?: string;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = meta?.code;
    this.feature = meta?.feature;
    this.required_plan = meta?.required_plan;
    this.current_plan = meta?.current_plan;
    this.quota_exceeded = meta?.quota_exceeded;
    this.limit = meta?.limit;
    this.used = meta?.used;
    this.upgrade_url = meta?.upgrade_url;
  }
}

export function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
}

export function fileUrl(path: string): string {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${apiBase()}${path}`;
}

function authHeaders(extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("mizan_token");
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

async function buildApiError(response: Response): Promise<ApiError> {
  try {
    const body = await response.json();
    const msg =
      typeof body.detail === "string"
        ? body.detail
        : Array.isArray(body.detail)
          ? body.detail.map((item: { msg?: string }) => item.msg || "Invalid input").join("; ")
          : response.statusText || "Request failed";
    return new ApiError(msg, response.status, {
      code: body.code,
      feature: body.feature,
      required_plan: body.required_plan,
      current_plan: body.current_plan,
      quota_exceeded: body.quota_exceeded,
      limit: body.limit,
      used: body.used,
      upgrade_url: body.upgrade_url,
    });
  } catch {
    return new ApiError(response.statusText || "Request failed", response.status);
  }
}

let refreshingPromise: Promise<boolean> | null = null;

async function tryRefreshToken(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (refreshingPromise) return refreshingPromise;
  refreshingPromise = (async () => {
    try {
      const refresh = localStorage.getItem("mizan_refresh_token");
      const res = await fetch(`${apiBase()}/api/v1/auth/refresh`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh || null }),
      });
      if (!res.ok) return false;
      const session: Session = await res.json();
      localStorage.setItem("mizan_token", session.access_token);
      if (session.refresh_token) localStorage.setItem("mizan_refresh_token", session.refresh_token);
      localStorage.setItem("mizan_email", session.email);
      localStorage.setItem("mizan_role", session.role);
      localStorage.setItem("mizan_name", session.full_name || "");
      return true;
    } catch {
      return false;
    } finally {
      refreshingPromise = null;
    }
  })();
  return refreshingPromise;
}

async function request<T>(path: string, init: RequestInit = {}, retryOnAuth = true): Promise<T> {
  const headers = authHeaders(init.headers);
  const res = await fetch(`${apiBase()}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
  if (res.status === 401 && retryOnAuth && !path.startsWith("/api/v1/auth/")) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return request<T>(path, init, false);
    }
  }
  if (!res.ok) throw await buildApiError(res);
  if (res.status === 204) return undefined as T;
  return res.json();
}

export function apiGet<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export function apiPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function apiDelete<T = void>(path: string): Promise<T> {
  return request<T>(path, { method: "DELETE" });
}

// ── Meta & Categories ────────────────────────────────────────────────────────

export function fetchMeta(): Promise<Meta> {
  return apiGet<Meta>("/api/v1/meta");
}

export function fetchCategories(): Promise<Category[]> {
  return apiGet<Category[]>("/api/v1/categories");
}

// ── Search & Voice ───────────────────────────────────────────────────────────

function filterPayload(query: string, filters: Filters, page = 1, limit = 10) {
  return {
    query,
    document_type: filters.document_type || null,
    category: filters.category || null,
    language: filters.language || null,
    institution: filters.institution || null,
    volume: filters.volume || null,
    year_from: filters.year_from ? Number(filters.year_from) : null,
    year_to: filters.year_to ? Number(filters.year_to) : null,
    verification_status: filters.verification_status || null,
    source_kind: filters.source_kind || null,
    search_mode: filters.search_mode || "basic",
    collection_scope: filters.collection_scope || "public",
    sort: filters.sort || "relevance",
    page,
    limit,
  };
}

export function searchDocuments(
  query: string,
  filters: Filters,
  page = 1,
  limit = 10,
): Promise<SearchResponse> {
  return apiPost<SearchResponse>("/api/v1/search", filterPayload(query, filters, page, limit));
}

export function fetchSuggestions(q: string): Promise<SearchSuggestion[]> {
  return apiGet<SearchSuggestion[]>(`/api/v1/search/suggestions?q=${encodeURIComponent(q)}`);
}

export function composeBrief(query: string, filters: Filters): Promise<AnswerResponse> {
  return apiPost<AnswerResponse>("/api/v1/search/answer", filterPayload(query, filters));
}

export async function transcribeVoice(blob: Blob, filename: string): Promise<VoiceTranscribeResponse> {
  const form = new FormData();
  form.append("file", blob, filename);
  return request<VoiceTranscribeResponse>("/api/v1/search/transcribe", {
    method: "POST",
    body: form,
  });
}

export async function searchVoice(
  blob: Blob,
  filename: string,
  filters: Filters,
): Promise<SearchResponse> {
  const form = new FormData();
  form.append("file", blob, filename);
  if (filters.document_type) form.append("document_type", filters.document_type);
  if (filters.category) form.append("category", filters.category);
  if (filters.language) form.append("language", filters.language);
  if (filters.institution) form.append("institution", filters.institution);
  if (filters.volume) form.append("volume", filters.volume);
  if (filters.year_from) form.append("year_from", filters.year_from);
  if (filters.year_to) form.append("year_to", filters.year_to);
  form.append("limit", "10");
  return request<SearchResponse>("/api/v1/search/voice", {
    method: "POST",
    body: form,
  });
}

// ── Documents & Reader ───────────────────────────────────────────────────────

export function fetchDocumentsPage(params: {
  page?: number;
  pageSize?: number;
  q?: string;
  documentType?: string;
  category?: string;
  language?: string;
  institution?: string;
  volume?: string;
  yearFrom?: string;
  yearTo?: string;
  verificationStatus?: string;
  scope?: "public" | "private" | "all";
  sort?: string;
}): Promise<DocumentPageResponse> {
  const qs = new URLSearchParams();
  qs.set("page", String(params.page ?? 1));
  qs.set("page_size", String(params.pageSize ?? 12));
  if (params.q) qs.set("q", params.q);
  if (params.documentType) qs.set("document_type", params.documentType);
  if (params.category) qs.set("category", params.category);
  if (params.language) qs.set("language", params.language);
  if (params.institution) qs.set("institution", params.institution);
  if (params.volume) qs.set("volume", params.volume);
  if (params.yearFrom) qs.set("year_from", params.yearFrom);
  if (params.yearTo) qs.set("year_to", params.yearTo);
  if (params.verificationStatus) qs.set("verification_status", params.verificationStatus);
  if (params.scope) qs.set("scope", params.scope);
  if (params.sort) qs.set("sort", params.sort);
  return apiGet<DocumentPageResponse>(`/api/v1/documents?${qs.toString()}`);
}

export function fetchDocuments(page = 1, pageSize = 8, documentType?: string): Promise<LegalDocument[]> {
  return fetchDocumentsPage({ page, pageSize, documentType }).then((r) => r.items);
}

export function fetchDocument(id: string): Promise<LegalDocument> {
  return apiGet<LegalDocument>(`/api/v1/documents/${id}`);
}

export function fetchDocumentPage(id: string, page: number): Promise<PageViewResponse> {
  return apiGet<PageViewResponse>(`/api/v1/documents/${id}/pages/${page}`);
}

// ── AI Legal Assistant (RAG) ─────────────────────────────────────────────────

export function askAssistant(payload: {
  question: string;
  conversation_id?: string | null;
  language?: string | null;
  filters?: Filters;
}): Promise<AssistantAskResponse> {
  return apiPost<AssistantAskResponse>("/api/v1/assistant/ask", {
    question: payload.question,
    conversation_id: payload.conversation_id || null,
    language: payload.language || null,
    filters: payload.filters ? filterPayload(payload.question, payload.filters, 1, 8) : null,
  });
}

export function fetchConversations(): Promise<Conversation[]> {
  return apiGet<Conversation[]>("/api/v1/assistant/conversations");
}

export function fetchConversation(id: string): Promise<ConversationDetail> {
  return apiGet<ConversationDetail>(`/api/v1/assistant/conversations/${id}`);
}

export function deleteConversation(id: string): Promise<void> {
  return apiDelete(`/api/v1/assistant/conversations/${id}`);
}

// ── Court Cases ──────────────────────────────────────────────────────────────

export function searchCases(payload: {
  query?: string;
  court_name?: string;
  court_level?: string;
  volume_number?: string;
  language?: string;
  category_id?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}): Promise<CaseListResponse> {
  return apiPost<CaseListResponse>("/api/v1/cases/search", {
    query: payload.query || "",
    court_name: payload.court_name || null,
    court_level: payload.court_level || null,
    volume_number: payload.volume_number || null,
    language: payload.language || null,
    category_id: payload.category_id || null,
    date_from: payload.date_from || null,
    date_to: payload.date_to || null,
    page: payload.page ?? 1,
    page_size: payload.page_size ?? 20,
  });
}

export function fetchCaseDetail(id: string): Promise<CaseDetail> {
  return apiGet<CaseDetail>(`/api/v1/cases/${id}`);
}

// ── Auth & Users ─────────────────────────────────────────────────────────────

export type Session = {
  access_token: string;
  refresh_token?: string | null;
  email: string;
  role: string;
  full_name: string;
  preferred_language?: string;
  email_verified?: boolean;
};

export function login(email: string, password: string): Promise<Session> {
  return apiPost("/api/v1/auth/login", { email, password });
}

export function register(
  fullName: string,
  email: string,
  password: string,
  preferredLanguage = "en",
): Promise<Session> {
  return apiPost("/api/v1/auth/register", {
    full_name: fullName.trim(),
    email,
    password,
    preferred_language: preferredLanguage,
  });
}

export function logoutApi(refreshToken?: string | null): Promise<{ message: string }> {
  return apiPost("/api/v1/auth/logout", { refresh_token: refreshToken || null });
}

export function forgotPassword(email: string): Promise<{ message: string }> {
  return apiPost("/api/v1/auth/forgot-password", { email });
}

export function resetPassword(token: string, new_password: string): Promise<{ message: string }> {
  return apiPost("/api/v1/auth/reset-password", { token, new_password });
}

export function fetchMe(): Promise<UserProfile> {
  return apiGet<UserProfile>("/api/v1/users/me");
}

export function updateMe(data: { full_name?: string; preferred_language?: string }): Promise<UserProfile> {
  return apiPatch<UserProfile>("/api/v1/users/me", data);
}

export function changePassword(current_password: string, new_password: string): Promise<{ message: string }> {
  return apiPatch("/api/v1/users/me/password", { current_password, new_password });
}

export function fetchUserDashboard(): Promise<UserDashboardData> {
  return apiGet<UserDashboardData>("/api/v1/users/me/dashboard");
}

// ── Bookmarks & History ──────────────────────────────────────────────────────

export function fetchBookmarks(): Promise<BookmarkItem[]> {
  return apiGet<BookmarkItem[]>("/api/v1/bookmarks");
}

export function addBookmark(payload: { document_id?: string; case_id?: string; notes?: string }): Promise<BookmarkItem> {
  return apiPost<BookmarkItem>("/api/v1/bookmarks", payload);
}

export function removeBookmark(id: string): Promise<void> {
  return apiDelete(`/api/v1/bookmarks/${id}`);
}

export function fetchSearchHistory(): Promise<SearchHistoryItem[]> {
  return apiGet<SearchHistoryItem[]>("/api/v1/history");
}

export function deleteHistoryItem(id: string): Promise<void> {
  return apiDelete(`/api/v1/history/${id}`);
}

export function clearAllHistory(): Promise<void> {
  return apiDelete("/api/v1/history");
}

// ── Contact ──────────────────────────────────────────────────────────────────

export function submitContactForm(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ message: string }> {
  return apiPost("/api/v1/contact", payload);
}

// ── Admin Console ────────────────────────────────────────────────────────────

export function fetchAdminDashboard(): Promise<AdminDashboardData> {
  return apiGet<AdminDashboardData>("/api/v1/admin/dashboard");
}

export function fetchAdminDocuments(status?: string): Promise<LegalDocument[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiGet<LegalDocument[]>(`/api/v1/admin/documents${qs}`);
}

export function fetchAdminProcessing(): Promise<ProcessingJob[]> {
  return apiGet<ProcessingJob[]>("/api/v1/admin/processing");
}

export function fetchAdminUsers(): Promise<UserProfile[]> {
  return apiGet<UserProfile[]>("/api/v1/admin/users");
}

export function updateAdminUser(
  userId: string,
  payload: { role?: string; is_active?: boolean; email_verified?: boolean },
): Promise<UserProfile> {
  return apiPatch<UserProfile>(`/api/v1/admin/users/${userId}`, payload);
}

export function fetchAdminAuditLogs(): Promise<AuditLogItem[]> {
  return apiGet<AuditLogItem[]>("/api/v1/admin/audit-logs");
}

export function fetchAdminConfig(): Promise<SystemConfig> {
  return apiGet<SystemConfig>("/api/v1/admin/config");
}

export async function uploadDocument(form: FormData): Promise<LegalDocument> {
  return request<LegalDocument>("/api/v1/documents/upload", {
    method: "POST",
    body: form,
  });
}

export function verifyDocument(
  id: string,
  payload: { verification_status: "verified" | "rejected" | "unverified"; publish: boolean; notes?: string },
): Promise<LegalDocument> {
  return apiPatch<LegalDocument>(`/api/v1/admin/documents/${id}/verify`, payload);
}

export function reprocessDocument(id: string): Promise<LegalDocument> {
  return apiPost<LegalDocument>(`/api/v1/admin/documents/${id}/reprocess`, {});
}

export function deleteDocument(id: string): Promise<void> {
  return apiDelete(`/api/v1/documents/${id}`);
}

export function updateDocumentMetadata(id: string, payload: Record<string, unknown>): Promise<LegalDocument> {
  return apiPatch<LegalDocument>(`/api/v1/documents/${id}`, payload);
}

export function reindexDocuments(): Promise<{ chunks: number; embedding_model: string }> {
  return apiPost("/api/v1/documents/reindex", {});
}

export function createCategory(payload: {
  slug: string;
  name_en: string;
  name_am: string;
  description_en?: string;
  description_am?: string;
  icon?: string;
}): Promise<Category> {
  return apiPost<Category>("/api/v1/admin/categories", payload);
}

export function deleteCategory(id: string): Promise<void> {
  return apiDelete(`/api/v1/admin/categories/${id}`);
}

export function createCourtCase(payload: {
  court_name: string;
  court_level: string;
  volume_number?: string | null;
  case_number: string;
  decision_date?: string | null;
  case_title: string;
  subject?: string;
  category_id?: string | null;
  language: string;
  summary?: string;
  judgment_text?: string;
  source_url?: string;
  verification_status: string;
  references: { document_id: string; article_number?: string; notes?: string }[];
}): Promise<CaseDetail> {
  return apiPost<CaseDetail>("/api/v1/admin/cases", payload);
}

export function deleteCourtCase(id: string): Promise<void> {
  return apiDelete(`/api/v1/admin/cases/${id}`);
}

export function analyzeDocument(id: string): Promise<DocumentAnalysis> {
  return apiPost<DocumentAnalysis>(`/api/v1/documents/${id}/analyze`, {});
}

export function deepCompareCases(caseId: string, limit = 8): Promise<SimilarCaseComparison[]> {
  return apiPost<SimilarCaseComparison[]>(`/api/v1/cases/${caseId}/deep-compare?limit=${limit}`, {});
}

// ── Subscriptions & Ethiopian Payments (Telebirr & Chapa) ────────────────────

export function fetchPlans(): Promise<Plan[]> {
  return apiGet<Plan[]>("/api/v1/billing/plans");
}

export function fetchMySubscription(): Promise<SubscriptionStatus> {
  return apiGet<SubscriptionStatus>("/api/v1/billing/my-subscription");
}

export function subscribePlan(payload: {
  plan_code: string;
  billing_cycle?: "monthly" | "yearly";
  currency?: "ETB" | "USD";
  organization_name?: string;
  license_domain?: string;
}): Promise<SubscriptionStatus> {
  return apiPost<SubscriptionStatus>("/api/v1/billing/subscribe", payload);
}

export function cancelSubscription(): Promise<SubscriptionStatus> {
  return apiPost<SubscriptionStatus>("/api/v1/billing/cancel", {});
}

export function startCheckout(payload: {
  plan_code: string;
  provider: "chapa" | "telebirr" | "manual_bank";
  billing_cycle: "monthly" | "yearly";
  currency: "ETB" | "USD";
  phone_number?: string;
  organization_name?: string;
  license_domain?: string;
}): Promise<CheckoutResponse> {
  return apiPost<CheckoutResponse>("/api/v1/billing/checkout", payload);
}

export function confirmSandboxPayment(txRef: string): Promise<SubscriptionStatus> {
  return apiPost<SubscriptionStatus>(`/api/v1/billing/payments/${encodeURIComponent(txRef)}/confirm-sandbox`, {});
}

export function verifyPayment(txRef: string): Promise<PaymentItem> {
  return apiPost<PaymentItem>(`/api/v1/billing/verify/${encodeURIComponent(txRef)}`, {});
}

// ── Institutional Workspaces & Enterprise API Keys ───────────────────────────

export function fetchMyOrganizations(): Promise<Organization[]> {
  return apiGet<Organization[]>("/api/v1/organizations/me");
}

export function createOrganization(payload: {
  name: string;
  org_type: "law_firm" | "university" | "enterprise";
  license_domain?: string;
}): Promise<Organization> {
  return apiPost<Organization>("/api/v1/organizations", payload);
}

export function addOrganizationMember(
  orgId: string,
  payload: { email: string; member_role: string },
): Promise<OrganizationMember> {
  return apiPost<OrganizationMember>(`/api/v1/organizations/${orgId}/members`, payload);
}

export function removeOrganizationMember(orgId: string, memberId: string): Promise<void> {
  return apiDelete(`/api/v1/organizations/${orgId}/members/${memberId}`);
}

export function fetchOrgDocuments(orgId: string): Promise<LegalDocument[]> {
  return apiGet<LegalDocument[]>(`/api/v1/organizations/${orgId}/documents`);
}

export function fetchOrgApiKeys(orgId: string): Promise<ApiKeyItem[]> {
  return apiGet<ApiKeyItem[]>(`/api/v1/organizations/${orgId}/api-keys`);
}

export function createOrgApiKey(orgId: string, name: string): Promise<ApiKeyCreated> {
  return apiPost<ApiKeyCreated>(`/api/v1/organizations/${orgId}/api-keys`, { name });
}

export function revokeOrgApiKey(orgId: string, keyId: string): Promise<void> {
  return apiDelete(`/api/v1/organizations/${orgId}/api-keys/${keyId}`);
}

// ── Admin Plans, Subscriptions & Payments ────────────────────────────────────

export function fetchAdminPlans(): Promise<Plan[]> {
  return apiGet<Plan[]>("/api/v1/admin/plans");
}

export function updateAdminPlan(planId: string, payload: Partial<Plan>): Promise<Plan> {
  return apiPatch<Plan>(`/api/v1/admin/plans/${planId}`, payload);
}

export function fetchAdminSubscriptions(): Promise<SubscriptionItem[]> {
  return apiGet<SubscriptionItem[]>("/api/v1/admin/subscriptions");
}

export function updateAdminSubscription(
  subId: string,
  payload: { plan_code?: string; status?: string; billing_cycle?: string; extend_days?: number },
): Promise<SubscriptionItem> {
  return apiPatch<SubscriptionItem>(`/api/v1/admin/subscriptions/${subId}`, payload);
}

export function fetchAdminPayments(): Promise<PaymentItem[]> {
  return apiGet<PaymentItem[]>("/api/v1/admin/payments");
}

export function updateAdminPayment(
  paymentId: string,
  payload: { status: "paid" | "failed" | "refunded" | "canceled"; admin_notes?: string },
): Promise<PaymentItem> {
  return apiPatch<PaymentItem>(`/api/v1/admin/payments/${paymentId}`, payload);
}

export function fetchAdminOrganizations(): Promise<Organization[]> {
  return apiGet<Organization[]>("/api/v1/admin/organizations");
}
