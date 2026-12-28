export type DocumentType =
  | "constitution"
  | "proclamation"
  | "laws"
  | "regulation"
  | "case"
  | "judgment"
  | "other"
  | "directive";

export type UserRole = "visitor" | "user" | "researcher" | "admin" | "super_admin";

export type Category = {
  id: string;
  slug: string;
  name_en: string;
  name_am: string;
  description_en: string | null;
  description_am: string | null;
  icon: string | null;
  document_count: number;
};

export type Chunk = {
  id: string;
  chunk_index: number;
  content: string;
  page_number: number;
  article_number: string | null;
  article_ref: string | null;
  section_title: string | null;
  language: string;
  ocr_confidence: number | null;
  extraction_method: string;
  source_reference: string | null;
};

export type DocumentVersion = {
  id: string;
  version_number: number;
  document_checksum: string;
  change_summary: string | null;
  created_at: string;
};

export type ProcessingJob = {
  id: string;
  document_id: string;
  document_title: string | null;
  job_type: string;
  status: string;
  progress_percent: number;
  pages_total: number;
  pages_processed: number;
  ocr_pages_count: number;
  avg_ocr_confidence: number | null;
  error_message: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
};

export type LegalDocument = {
  id: string;
  title: string;
  proclamation_number: string | null;
  year: number | null;
  publication_year: number | null;
  volume_number: string | null;
  gazette_issue: string | null;
  institution: string | null;
  document_type: string;
  language: string;
  publication_date: string | null;
  effective_date: string | null;
  effective_date_rule: string | null;
  amendment_status: string;
  repeal_status: string;
  source_url: string | null;
  verification_status: string;
  processing_status: string;
  status: string;
  source_filename: string;
  page_count: number;
  ocr_confidence: number | null;
  extraction_method: string | null;
  error_message: string | null;
  notice: string | null;
  summary: string | null;
  is_demo: boolean;
  is_archived: boolean;
  access_count: number;
  organization_id?: string | null;
  visibility?: string;
  content_hash: string;
  document_checksum: string;
  categories: Category[];
  created_at: string;
  updated_at: string | null;
  download_url?: string;
  chunks?: Chunk[];
  versions?: DocumentVersion[];
  processing_jobs?: ProcessingJob[];
  related_documents?: LegalDocument[];
};

export type DocumentPageResponse = {
  items: LegalDocument[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
};

export type PageViewResponse = {
  document_id: string;
  page_number: number;
  page_count: number;
  text: string;
  chunks: Chunk[];
  image_available: boolean;
};

export type SearchHit = {
  chunk_id: string;
  document_id: string;
  title: string;
  proclamation_number: string | null;
  year: number | null;
  volume_number: string | null;
  gazette_issue: string | null;
  institution: string | null;
  document_type: string;
  language: string;
  excerpt: string;
  page_number: number;
  article_number: string | null;
  article_ref: string | null;
  section_title: string | null;
  citation: string;
  score: number;
  verification_status: string;
  effective_date_rule: string | null;
  is_demo: boolean;
  source_url: string;
  reader_url: string | null;
};

export type SearchResponse = {
  query: string;
  normalized_query: string | null;
  transcript: string | null;
  language: string;
  took_ms: number;
  cached: boolean;
  low_confidence: boolean;
  total_candidates: number;
  page: number;
  limit: number;
  results: SearchHit[];
  suggestions?: SearchSuggestion[];
};

export type SearchSuggestion = {
  text: string;
  kind: string;
  document_id: string | null;
  proclamation_number?: string | null;
  volume_number?: string | null;
  category_slug?: string | null;
  indexed?: boolean;
  effective_clause?: string | null;
  note?: string | null;
};

export type VoiceTranscribeResponse = {
  transcript: string;
  detected_language: string;
  backend: string;
  disclaimer: string;
};

export type AnswerResponse = {
  query: string;
  answer: string;
  low_confidence: boolean;
  used_model: string;
  results: SearchHit[];
};

export type Citation = {
  document_id: string;
  title: string;
  document_type: string;
  proclamation_number: string | null;
  article_number: string | null;
  page_number: number;
  verification_status: string;
  excerpt: string;
  score: number;
  source_url: string;
};

export type AssistantAskResponse = {
  conversation_id: string | null;
  question: string;
  detected_language: string;
  answer: string;
  verified_facts: string[];
  interpretation_notes: string[];
  missing_evidence: string | null;
  insufficient_evidence: boolean;
  disclaimer: string;
  used_model: string;
  citations: Citation[];
  related_documents: LegalDocument[];
};

export type Conversation = {
  id: string;
  title: string;
  language: string;
  created_at: string;
  updated_at: string;
  message_count: number;
};

export type ConversationMessage = {
  id: string;
  role: string;
  content: string;
  language: string;
  citations_json: Citation[];
  insufficient_evidence: boolean;
  used_model: string | null;
  created_at: string;
};

export type ConversationDetail = Conversation & {
  messages: ConversationMessage[];
};

export type CourtCaseReference = {
  id: string;
  document_id: string;
  document_title: string;
  proclamation_number: string | null;
  article_number: string | null;
  notes: string | null;
};

export type CourtCase = {
  id: string;
  court_name: string;
  court_level: string;
  volume_number: string | null;
  case_number: string;
  decision_date: string | null;
  case_title: string;
  subject: string | null;
  category_id: string | null;
  category_name: string | null;
  language: string;
  summary: string | null;
  judgment_document_id: string | null;
  source_url: string | null;
  verification_status: string;
  is_demo: boolean;
  created_at: string;
};

export type CaseDetail = CourtCase & {
  judgment_text: string | null;
  references: CourtCaseReference[];
  related_cases: CourtCase[];
};

export type CaseListResponse = {
  items: CourtCase[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
  collection_populated: boolean;
  notice: string | null;
};

export type UserProfile = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  preferred_language: string;
  email_verified: boolean;
  is_active: boolean;
  subscription_tier?: string;
  created_at: string;
};

export type BookmarkItem = {
  id: string;
  document_id: string | null;
  case_id: string | null;
  notes: string | null;
  created_at: string;
  document: LegalDocument | null;
  court_case: CourtCase | null;
};

export type SearchHistoryItem = {
  id: string;
  query: string;
  search_type: string;
  detected_language: string;
  filters_json: Record<string, unknown>;
  results_count: number;
  took_ms: number | null;
  created_at: string;
};

export type UserDashboardData = {
  user: UserProfile;
  bookmarks_count: number;
  searches_count: number;
  conversations_count: number;
  recent_searches: SearchHistoryItem[];
  saved_documents: BookmarkItem[];
  recent_documents: LegalDocument[];
};

export type PlatformStats = {
  total_published_documents: number;
  total_court_cases: number;
  total_indexed_passages: number;
  total_categories: number;
  verified_documents_count: number;
  supported_languages: string[];
};

export type CatalogueEntry = {
  id: string;
  section: string;
  title_en: string;
  title_am: string;
  document_type: string;
  proclamation_number: string | null;
  publication_year: number | null;
  volume_number: string;
  gazette_issue: string | null;
  institution: string;
  category_slug: string;
  effective_clause: string;
  summary: string;
  indexed: boolean;
};

export type Meta = {
  document_types: string[];
  institutions: string[];
  years: number[];
  languages: string[];
  volumes?: string[];
  categories: Category[];
  court_levels: string[];
  legal_codes?: CatalogueEntry[];
  negarit_gazeta_laws?: CatalogueEntry[];
  cassation_volumes?: CatalogueEntry[];
  commencement_clause?: string | null;
  demo_count: number;
  embedding_model: string;
  stats: PlatformStats;
};

export type AdminDashboardData = {
  total_users: number;
  total_documents: number;
  published_documents: number;
  total_court_decisions: number;
  pending_processing: number;
  failed_ocr_jobs: number;
  needs_review_documents: number;
  total_searches: number;
  active_paid_subscriptions?: number;
  monthly_revenue_etb?: number;
  monthly_ai_questions?: number;
  total_organizations?: number;
  most_accessed_documents: LegalDocument[];
  recent_jobs: ProcessingJob[];
};

export type AuditLogItem = {
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details_json: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
};

export type SystemConfig = {
  environment: string;
  embedding_backend: string;
  embedding_model: string;
  asr_backend: string;
  ocr_engine: string;
  ocr_languages: string;
  ocr_low_confidence_threshold: number;
  reranker_enabled: boolean;
  email_verification_required: boolean;
  database_status: string;
  redis_status: string;
  backup_dir: string;
};

export type SearchMode = "basic" | "advanced" | "semantic" | "cross_lingual" | "custom_ai";
export type CollectionScope = "public" | "private" | "all";

export type Filters = {
  document_type: string;
  category: string;
  language: string;
  year_from: string;
  year_to: string;
  institution: string;
  volume: string;
  verification_status: string;
  source_kind: string;
  search_mode: SearchMode;
  collection_scope: CollectionScope;
  sort: "relevance" | "newest" | "oldest";
};

export const emptyFilters: Filters = {
  document_type: "",
  category: "",
  language: "",
  year_from: "",
  year_to: "",
  institution: "",
  volume: "",
  verification_status: "",
  source_kind: "",
  search_mode: "basic",
  collection_scope: "public",
  sort: "relevance",
};

// ── Business Model, Subscriptions, Payments & Workspaces ─────────────────────

export type Plan = {
  id: string;
  code: string;
  name_en: string;
  name_am: string;
  tagline_en: string;
  tagline_am: string;
  tier_rank: number;
  audience: string;
  billing_type: string;
  price_etb_monthly: number;
  price_etb_yearly: number;
  price_usd_monthly: number;
  price_usd_yearly: number;
  max_seats: number;
  ai_questions_limit: number;
  search_limit: number;
  voice_search_limit: number;
  doc_analysis_limit: number;
  features_json: Record<string, boolean>;
  is_active: boolean;
  is_popular: boolean;
};

export type UsageMetric = {
  feature: string;
  used: number;
  limit: number;
  unlimited: boolean;
  allowed: boolean;
};

export type SubscriptionItem = {
  id: string;
  user_id: string | null;
  user_email: string | null;
  organization_id: string | null;
  organization_name: string | null;
  plan: Plan;
  status: string;
  billing_cycle: string;
  currency: string;
  auto_renew: boolean;
  current_period_start: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
};

export type PaymentItem = {
  id: string;
  subscription_id: string | null;
  user_id: string;
  user_email: string | null;
  organization_id: string | null;
  plan_code: string;
  plan_name: string;
  provider: string;
  tx_ref: string;
  provider_ref: string | null;
  amount: number;
  currency: string;
  billing_cycle: string;
  status: string;
  checkout_url: string | null;
  phone_number: string | null;
  verified_at: string | null;
  admin_notes: string | null;
  created_at: string;
};

export type OrganizationMember = {
  id: string;
  organization_id: string;
  user_id: string;
  user_email: string;
  full_name: string;
  member_role: string;
  status: string;
  joined_at: string;
};

export type Organization = {
  id: string;
  name: string;
  slug: string;
  org_type: string;
  owner_user_id: string;
  license_domain: string | null;
  seat_limit: number;
  used_seats: number;
  is_active: boolean;
  private_documents_count: number;
  created_at: string;
  members: OrganizationMember[];
};

export type SubscriptionStatus = {
  plan: Plan;
  subscription: SubscriptionItem | null;
  organization: Organization | null;
  period_key: string;
  usage: UsageMetric[];
  recent_payments: PaymentItem[];
  payment_mode: string;
  is_admin_bypass: boolean;
};

export type CheckoutResponse = {
  payment: PaymentItem;
  sandbox: boolean;
  message: string;
};

export type ApiKeyItem = {
  id: string;
  name: string;
  key_prefix: string;
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
};

export type ApiKeyCreated = ApiKeyItem & {
  raw_key: string;
};

export type SimilarCaseComparison = {
  case: CourtCase;
  similarity_score: number;
  similarities: string[];
  differences: string[];
};

export type DocumentAnalysis = {
  document_id: string;
  title: string;
  proclamation_number: string | null;
  amendment_status: string;
  repeal_status: string;
  verification_status: string;
  effective_date_rule: string | null;
  key_articles: string[];
  summary: string;
  disclaimer: string;
};
