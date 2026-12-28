"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Eye,
  FileText,
  FolderPlus,
  Gavel,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { documentTypeOptions } from "@/lib/documentTypes";
import {
  createCategory,
  createCourtCase,
  deleteCategory,
  deleteCourtCase,
  deleteDocument,
  fetchAdminAuditLogs,
  fetchAdminConfig,
  fetchAdminDashboard,
  fetchAdminDocuments,
  fetchAdminOrganizations,
  fetchAdminPayments,
  fetchAdminPlans,
  fetchAdminProcessing,
  fetchAdminSubscriptions,
  fetchAdminUsers,
  fetchDocument,
  fetchMeta,
  reindexDocuments,
  reprocessDocument,
  searchCases,
  updateAdminPayment,
  updateAdminPlan,
  updateAdminSubscription,
  updateAdminUser,
  updateDocumentMetadata,
  uploadDocument,
  verifyDocument,
} from "@/lib/api";
import type { LegalDocument } from "@/lib/types";
import { useAuth } from "@/components/Providers";

type AdminTab = "overview" | "documents" | "processing" | "cases" | "categories" | "users" | "billing" | "audit" | "config";

export default function AdminDashboardPage() {
  const auth = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [statusFilter, setStatusFilter] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [reviewDoc, setReviewDoc] = useState<LegalDocument | null>(null);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewDocType, setReviewDocType] = useState("proclamation");
  const [reviewLanguage, setReviewLanguage] = useState("en");
  const [reviewProcNo, setReviewProcNo] = useState("");
  const [reviewVolume, setReviewVolume] = useState("");
  const [reviewGazetteIssue, setReviewGazetteIssue] = useState("");
  const [reviewEffectiveRule, setReviewEffectiveRule] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  function loadIntoReviewPanel(doc: LegalDocument) {
    setReviewDoc(doc);
    setReviewTitle(doc.title || "");
    setReviewDocType(doc.document_type || "proclamation");
    setReviewLanguage(doc.language || "en");
    setReviewProcNo(doc.proclamation_number || "");
    setReviewVolume(doc.volume_number || "");
    setReviewGazetteIssue(doc.gazette_issue || "");
    setReviewEffectiveRule(doc.effective_date_rule || "");
  }

  const isAdmin = auth.isAdmin;

  const { data: dash } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: fetchAdminDashboard,
    enabled: isAdmin,
  });
  const { data: meta } = useQuery({
    queryKey: ["meta"],
    queryFn: fetchMeta,
    enabled: isAdmin,
  });
  const { data: docs = [] } = useQuery({
    queryKey: ["admin-docs", statusFilter],
    queryFn: () => fetchAdminDocuments(statusFilter || undefined),
    enabled: isAdmin && (tab === "documents" || tab === "cases"),
  });
  const { data: jobs = [] } = useQuery({
    queryKey: ["admin-jobs"],
    queryFn: fetchAdminProcessing,
    enabled: isAdmin && tab === "processing",
  });
  const { data: users = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: fetchAdminUsers,
    enabled: isAdmin && tab === "users",
  });
  const { data: adminPlans = [] } = useQuery({
    queryKey: ["admin-plans"],
    queryFn: fetchAdminPlans,
    enabled: isAdmin && tab === "billing",
  });
  const { data: adminSubs = [] } = useQuery({
    queryKey: ["admin-subscriptions"],
    queryFn: fetchAdminSubscriptions,
    enabled: isAdmin && tab === "billing",
  });
  const { data: adminPayments = [] } = useQuery({
    queryKey: ["admin-payments"],
    queryFn: fetchAdminPayments,
    enabled: isAdmin && tab === "billing",
  });
  const { data: adminOrgs = [] } = useQuery({
    queryKey: ["admin-organizations"],
    queryFn: fetchAdminOrganizations,
    enabled: isAdmin && tab === "billing",
  });
  const { data: logs = [] } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: fetchAdminAuditLogs,
    enabled: isAdmin && tab === "audit",
  });
  const { data: config } = useQuery({
    queryKey: ["admin-config"],
    queryFn: fetchAdminConfig,
    enabled: isAdmin && tab === "config",
  });
  const { data: casesPage } = useQuery({
    queryKey: ["admin-cases"],
    queryFn: () => searchCases({ page: 1, page_size: 50 }),
    enabled: isAdmin && tab === "cases",
  });

  async function refreshAll() {
    await qc.invalidateQueries();
  }

  async function handleUpload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      const formEl = e.currentTarget;
      const form = new FormData(formEl);
      const uploaded = await uploadDocument(form);
      loadIntoReviewPanel(uploaded);
      const chunkCount = uploaded.chunks?.length ?? 0;
      if (uploaded.processing_status === "published") {
        setMsg(`Loaded "${uploaded.title}", AI OCR recognized ${chunkCount} passage(s) (${uploaded.extraction_method || "ocr"}), and pushed live to users.`);
      } else {
        setMsg(`Loaded "${uploaded.title}": AI OCR recognized ${chunkCount} passage(s) across ${uploaded.page_count} page(s). Inspect below and click Push to Users.`);
      }
      formEl.reset();
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleInspectOcr(id: string) {
    setMsg("");
    setErr("");
    try {
      const detail = await fetchDocument(id);
      loadIntoReviewPanel(detail);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Could not load OCR details");
    }
  }

  async function handleSaveAndPush(publishLive: boolean) {
    if (!reviewDoc) return;
    setMsg("");
    setErr("");
    setSavingReview(true);
    try {
      await updateDocumentMetadata(reviewDoc.id, {
        title: reviewTitle.trim() || reviewDoc.title,
        document_type: reviewDocType || reviewDoc.document_type,
        language: reviewLanguage || reviewDoc.language,
        proclamation_number: reviewProcNo.trim() || null,
        volume_number: reviewVolume.trim() || null,
        gazette_issue: reviewGazetteIssue.trim() || null,
        effective_date_rule: reviewEffectiveRule.trim() || null,
      });
      if (publishLive) {
        const verified = await verifyDocument(reviewDoc.id, { verification_status: "verified", publish: true });
        setMsg(`"${verified.title}" is verified and pushed live to users in Search, Documents & AI Assistant.`);
      } else {
        setMsg(`Saved updated OCR metadata for "${reviewTitle || reviewDoc.title}".`);
      }
      const latest = await fetchDocument(reviewDoc.id);
      loadIntoReviewPanel(latest);
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed saving/pushing document");
    } finally {
      setSavingReview(false);
    }
  }

  async function handleVerify(id: string, verification_status: "verified" | "rejected", publish: boolean) {
    setMsg("");
    setErr("");
    try {
      const updated = await verifyDocument(id, { verification_status, publish });
      setMsg(
        publish
          ? `Pushed "${updated.title}" live to users (${updated.processing_status} · ${updated.verification_status}).`
          : `Document "${updated.title}" -> ${updated.processing_status} (${updated.verification_status}).`,
      );
      if (reviewDoc?.id === id) {
        const latest = await fetchDocument(id);
        loadIntoReviewPanel(latest);
      }
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Verification failed");
    }
  }

  async function handleReprocess(id: string) {
    setMsg("");
    setErr("");
    try {
      const updated = await reprocessDocument(id);
      setMsg(`Reprocessed "${updated.title}" (${updated.processing_status}).`);
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Reprocess failed");
    }
  }

  async function handleDeleteDoc(id: string) {
    setMsg("");
    setErr("");
    try {
      await deleteDocument(id);
      setMsg("Document deleted.");
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Delete failed");
    }
  }

  async function handleReindex() {
    setMsg("");
    setErr("");
    setBusy(true);
    try {
      const res = await reindexDocuments();
      setMsg(`Re-embedded ${res.chunks} chunks using ${res.embedding_model}.`);
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Re-embed failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const fd = new FormData(e.currentTarget);
    try {
      await createCategory({
        slug: String(fd.get("slug") || ""),
        name_en: String(fd.get("name_en") || ""),
        name_am: String(fd.get("name_am") || ""),
        description_en: String(fd.get("description_en") || "") || undefined,
      });
      setMsg("Category created.");
      e.currentTarget.reset();
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed to create category");
    }
  }

  async function handleCreateCase(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const fd = new FormData(e.currentTarget);
    const refDocId = String(fd.get("ref_document_id") || "");
    const refArticle = String(fd.get("ref_article") || "");
    try {
      await createCourtCase({
        court_name: String(fd.get("court_name") || ""),
        court_level: String(fd.get("court_level") || ""),
        volume_number: String(fd.get("volume_number") || "") || null,
        case_number: String(fd.get("case_number") || ""),
        decision_date: String(fd.get("decision_date") || "") || null,
        case_title: String(fd.get("case_title") || ""),
        subject: String(fd.get("subject") || "") || undefined,
        language: String(fd.get("language") || "en"),
        summary: String(fd.get("summary") || "") || undefined,
        judgment_text: String(fd.get("judgment_text") || "") || undefined,
        verification_status: String(fd.get("verification_status") || "verified"),
        references: refDocId ? [{ document_id: refDocId, article_number: refArticle || undefined }] : [],
      });
      setMsg("Authentic court decision imported.");
      e.currentTarget.reset();
      await refreshAll();
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Failed to import court case");
    }
  }

  if (!auth.ready) return <div className="h-64 shimmer rounded-3xl" />;

  if (!isAdmin) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="glass max-w-md rounded-3xl p-8 text-center space-y-4">
          <ShieldAlert className="h-12 w-12 text-clay mx-auto" />
          <h1 className="text-xl font-bold text-navy">Administrator Access Required</h1>
          <p className="text-sm text-navy/65">
            Sign in with an administrator or super administrator account to access document ingestion, OCR review, and platform analytics.
          </p>
          <Link href="/login" className="btn-primary w-full">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const TABS: { id: AdminTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "documents", label: "Documents & OCR" },
    { id: "processing", label: "Processing Jobs" },
    { id: "cases", label: "Court Cases" },
    { id: "categories", label: "Categories" },
    { id: "users", label: "Users & Roles" },
    { id: "billing", label: "Plans & Billing" },
    { id: "audit", label: "Audit Logs" },
    { id: "config", label: "Configuration" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Administration Console</p>
          <h1 className="text-3xl font-bold text-navy">Platform Governance &amp; Ingestion</h1>
        </div>
        <button type="button" onClick={() => void handleReindex()} disabled={busy} className="btn-secondary !py-2 !text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} /> Re-embed All Chunks
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-navy/10 bg-surface p-1.5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === item.id ? "bg-navy-solid text-white" : "text-navy/70 hover:bg-navy/5"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {msg && (
        <div className="rounded-2xl border border-teal/30 bg-teal/10 px-4 py-3 text-xs font-semibold text-teal">
          {msg}
        </div>
      )}
      {err && (
        <div className="rounded-2xl border border-clay/30 bg-clay/10 px-4 py-3 text-xs font-semibold text-clay">
          {err}
        </div>
      )}

      {/* OVERVIEW TAB */}
      {tab === "overview" && dash && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Registered Users", val: dash.total_users, icon: Users },
              { label: "Total Legal Docs", val: dash.total_documents, icon: FileText },
              { label: "Published Docs", val: dash.published_documents, icon: CheckCircle2 },
              { label: "Court Decisions", val: dash.total_court_decisions, icon: Gavel },
              { label: "Needs Review", val: dash.needs_review_documents, icon: AlertTriangle },
              { label: "Pending Jobs", val: dash.pending_processing, icon: Activity },
              { label: "Failed OCR Jobs", val: dash.failed_ocr_jobs, icon: ShieldAlert },
              { label: "Total Searches", val: dash.total_searches, icon: Cpu },
              { label: "Paid Subscriptions", val: dash.active_paid_subscriptions ?? 0, icon: ShieldCheck },
              { label: "Verified Revenue (ETB)", val: Math.round(dash.monthly_revenue_etb ?? 0), icon: Activity },
              { label: "Monthly AI Questions", val: dash.monthly_ai_questions ?? 0, icon: Cpu },
              { label: "Organizations", val: dash.total_organizations ?? 0, icon: Users },
            ].map(({ label, val, icon: Icon }) => (
              <div key={label} className="glass rounded-3xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-navy/55">{label}</p>
                  <p className="mt-1 text-2xl font-bold text-navy">{val}</p>
                </div>
                <Icon className="h-6 w-6 text-gold" />
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass rounded-3xl p-5 space-y-3">
              <h2 className="text-base font-bold text-navy">Most Accessed Documents</h2>
              <ul className="space-y-2">
                {dash.most_accessed_documents.map((d) => (
                  <li key={d.id} className="flex items-center justify-between rounded-xl bg-paper px-3 py-2 text-xs">
                    <Link href={`/documents/${d.id}`} className="font-semibold text-navy hover:text-gold truncate">
                      {d.title}
                    </Link>
                    <span className="badge-navy shrink-0">{d.access_count} views</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="glass rounded-3xl p-5 space-y-3">
              <h2 className="text-base font-bold text-navy">Recent Processing Jobs</h2>
              <ul className="space-y-2">
                {dash.recent_jobs.map((j) => (
                  <li key={j.id} className="flex items-center justify-between rounded-xl bg-paper px-3 py-2 text-xs">
                    <span className="truncate font-medium text-navy">{j.document_title || j.document_id}</span>
                    <span className={j.status === "failed" ? "badge-clay" : j.status === "published" ? "badge-green" : "badge-gold"}>
                      {j.status} ({j.progress_percent}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENTS & UPLOAD TAB */}
      {tab === "documents" && (
        <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
          <form onSubmit={handleUpload} className="glass h-fit rounded-3xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-gold" />
              <h2 className="text-base font-bold text-navy">Upload Legal Document</h2>
            </div>

            <input
              type="file"
              name="file"
              required
              accept=".pdf,.txt,.md,.png,.jpg,.jpeg,.tif,.tiff,.webp"
              className="input-base !text-xs"
            />
            <input name="title" placeholder="Document Title (auto-detected if blank)" className="input-base !py-2 !text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input name="proclamation_number" placeholder="Proc. No. (e.g. 213/2000)" className="input-base !py-2 !text-xs" />
              <input name="year" type="number" placeholder="Year" className="input-base !py-2 !text-xs" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input name="volume_number" placeholder="Volume (e.g. Vol. 24, 25th Year)" className="input-base !py-2 !text-xs" />
              <input name="gazette_issue" placeholder="Negarit Gazeta Issue" className="input-base !py-2 !text-xs" />
            </div>
            <input
              name="effective_date_rule"
              placeholder="Effective clause (e.g. Force on Federal Negarit Gazeta date)"
              className="input-base !py-2 !text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select name="document_type" className="input-base !py-2 !text-xs">
                <option value="">Auto-detect type</option>
                {documentTypeOptions(meta?.document_types).map((dt) => (
                  <option key={dt} value={dt}>{dt}</option>
                ))}
              </select>
              <select name="language" className="input-base !py-2 !text-xs">
                <option value="">Auto-detect lang</option>
                <option value="en">English</option>
                <option value="am">Amharic</option>
                <option value="mul">Bilingual</option>
              </select>
            </div>
            <input name="institution" placeholder="Issuing Institution" className="input-base !py-2 !text-xs" />
            <input name="source_url" placeholder="Official Source URL" className="input-base !py-2 !text-xs" />
            <textarea name="summary" rows={2} placeholder="Brief summary" className="input-base !py-2 !text-xs" />

            <label className="flex items-center gap-2 text-xs text-navy/75">
              <input type="checkbox" name="publish" value="true" />
              Run AI OCR and auto-push to users if validation passes
            </label>

            <button type="submit" disabled={busy} className="btn-primary w-full !py-2.5 !text-xs">
              {busy ? "Running AI OCR & Embeddings…" : "Load & Recognize by AI OCR"}
            </button>
          </form>

          <div className="space-y-4">
            {reviewDoc && (
              <div className="glass rounded-3xl border border-teal/35 p-5 space-y-4 animate-fade-up">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal">
                      AI OCR Recognition Preview &amp; Push to Users
                    </p>
                    <h3 className="text-base font-bold text-navy">{reviewDoc.title}</h3>
                    <p className="text-xs text-navy/60">
                      Method: {reviewDoc.extraction_method || "auto"} · {reviewDoc.page_count} page(s) ·{" "}
                      {reviewDoc.chunks?.length ?? 0} AI-indexed passage(s)
                      {reviewDoc.ocr_confidence != null ? ` · Confidence ${(reviewDoc.ocr_confidence * 100).toFixed(0)}%` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={reviewDoc.processing_status === "published" ? "badge-green" : "badge-gold"}>
                      {reviewDoc.processing_status}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReviewDoc(null)}
                      className="btn-secondary !py-1 !px-2.5 !text-xs"
                    >
                      Close
                    </button>
                  </div>
                </div>

                {(reviewDoc.notice || reviewDoc.error_message) && (
                  <div className="rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-navy/80">
                    {reviewDoc.error_message || reviewDoc.notice}
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  <input
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="Title recognized by AI"
                    className="input-base !py-1.5 !text-xs sm:col-span-2"
                  />
                  <select
                    value={reviewDocType}
                    onChange={(e) => setReviewDocType(e.target.value)}
                    className="input-base !py-1.5 !text-xs"
                  >
                    {documentTypeOptions(meta?.document_types).map((dt) => (
                      <option key={dt} value={dt}>{dt}</option>
                    ))}
                  </select>
                  <input
                    value={reviewProcNo}
                    onChange={(e) => setReviewProcNo(e.target.value)}
                    placeholder="Proc. No."
                    className="input-base !py-1.5 !text-xs"
                  />
                  <input
                    value={reviewVolume}
                    onChange={(e) => setReviewVolume(e.target.value)}
                    placeholder="Volume (e.g. Vol. 24)"
                    className="input-base !py-1.5 !text-xs"
                  />
                  <select
                    value={reviewLanguage}
                    onChange={(e) => setReviewLanguage(e.target.value)}
                    className="input-base !py-1.5 !text-xs"
                  >
                    <option value="en">English (en)</option>
                    <option value="am">Amharic (am)</option>
                    <option value="mul">Bilingual (mul)</option>
                  </select>
                  <input
                    value={reviewGazetteIssue}
                    onChange={(e) => setReviewGazetteIssue(e.target.value)}
                    placeholder="Gazette Issue"
                    className="input-base !py-1.5 !text-xs"
                  />
                  <input
                    value={reviewEffectiveRule}
                    onChange={(e) => setReviewEffectiveRule(e.target.value)}
                    placeholder="Commencement clause"
                    className="input-base !py-1.5 !text-xs sm:col-span-2"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-navy/55">
                    OCR-Extracted Legal Passages
                  </p>
                  <div className="max-h-56 overflow-y-auto space-y-2 rounded-2xl border border-navy/10 bg-paper p-3">
                    {!reviewDoc.chunks || reviewDoc.chunks.length === 0 ? (
                      <p className="text-xs text-navy/55">No OCR text chunks extracted.</p>
                    ) : (
                      reviewDoc.chunks.slice(0, 10).map((ch) => (
                        <div key={ch.id} className="rounded-xl bg-surface p-2.5 text-xs space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-teal font-semibold">
                            <span>Page {ch.page_number}</span>
                            {ch.article_number && <span>· {ch.article_number}</span>}
                            {ch.ocr_confidence != null && <span>· OCR {(ch.ocr_confidence * 100).toFixed(0)}%</span>}
                          </div>
                          <p className="text-navy/85 whitespace-pre-line line-clamp-4">{ch.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={savingReview}
                    onClick={() => void handleSaveAndPush(false)}
                    className="btn-secondary !py-2 !px-3.5 !text-xs"
                  >
                    Save Recognized Metadata
                  </button>
                  {reviewDoc.processing_status !== "failed" && (
                    <button
                      type="button"
                      disabled={savingReview}
                      onClick={() => void handleSaveAndPush(true)}
                      className="btn-teal !py-2 !px-4 !text-xs"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {reviewDoc.processing_status === "published" ? "Update & Keep Live for Users" : "Verify & Push to Users Live"}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="glass rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-navy">Document Review &amp; Push Queue</h2>
                <select
                  className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 text-xs text-navy"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {["pending", "uploaded", "processing", "ocr_completed", "indexed", "needs_review", "published", "failed"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-3">
                {docs.map((d) => (
                  <div key={d.id} className="rounded-2xl border border-navy/10 bg-paper p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link href={`/documents/${d.id}`} className="font-bold text-sm text-navy hover:text-gold">
                          {d.title}
                        </Link>
                        <p className="text-xs text-navy/55">
                          {d.document_type} · {d.language.toUpperCase()} · {d.page_count} pp. · {d.extraction_method || "—"}
                          {d.ocr_confidence != null ? ` · OCR ${(d.ocr_confidence * 100).toFixed(0)}%` : ""}
                        </p>
                        {d.error_message && <p className="text-xs text-clay mt-1">{d.error_message}</p>}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className={d.processing_status === "failed" ? "badge-clay" : d.processing_status === "published" ? "badge-green" : "badge-gold"}>
                          {d.processing_status}
                        </span>
                        <span className="badge-navy">{d.verification_status}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleInspectOcr(d.id)}
                        className="btn-primary !py-1.5 !px-3 !text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" /> Inspect AI OCR
                      </button>
                      {d.processing_status !== "failed" && d.processing_status !== "published" && (
                        <button
                          type="button"
                          onClick={() => void handleVerify(d.id, "verified", true)}
                          className="btn-teal !py-1.5 !px-3 !text-xs"
                        >
                          <Send className="h-3.5 w-3.5" /> Push to Users (Publish)
                        </button>
                      )}
                      {d.processing_status !== "failed" && d.verification_status !== "rejected" && (
                        <button
                          type="button"
                          onClick={() => void handleVerify(d.id, "rejected", false)}
                          className="btn-secondary !py-1.5 !px-3 !text-xs"
                        >
                          Flag Review
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleReprocess(d.id)}
                        className="btn-secondary !py-1.5 !px-3 !text-xs"
                      >
                        Reprocess OCR
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteDoc(d.id)}
                        className="btn-secondary !py-1.5 !px-3 !text-xs text-clay border-clay/30 ml-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PROCESSING JOBS TAB */}
      {tab === "processing" && (
        <div className="glass rounded-3xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy/10 text-navy/55 uppercase">
              <tr>
                <th className="py-2.5 pr-4">Document</th>
                <th className="py-2.5 pr-4">Type</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Pages</th>
                <th className="py-2.5 pr-4">OCR Conf.</th>
                <th className="py-2.5">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td className="py-3 pr-4 font-semibold text-navy">{j.document_title || j.document_id}</td>
                  <td className="py-3 pr-4">{j.job_type}</td>
                  <td className="py-3 pr-4">
                    <span className={j.status === "failed" ? "badge-clay" : "badge-gold"}>
                      {j.status} ({j.progress_percent}%)
                    </span>
                  </td>
                  <td className="py-3 pr-4">{j.pages_processed}/{j.pages_total} ({j.ocr_pages_count} OCR)</td>
                  <td className="py-3 pr-4">{j.avg_ocr_confidence != null ? `${(j.avg_ocr_confidence * 100).toFixed(1)}%` : "—"}</td>
                  <td className="py-3 text-clay">{j.error_message || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* COURT CASES TAB */}
      {tab === "cases" && (
        <div className="grid gap-6 lg:grid-cols-[400px_1fr]">
          <form onSubmit={handleCreateCase} className="glass h-fit rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <Gavel className="h-4 w-4 text-gold" /> Import Authentic Court Case
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <input name="case_number" required placeholder="Case Number (e.g. Cassation File 12345)" className="input-base !py-2 !text-xs" />
              <input name="volume_number" placeholder="Volume (e.g. Vol. 24)" className="input-base !py-2 !text-xs" />
            </div>
            <input name="case_title" required placeholder="Case Title" className="input-base !py-2 !text-xs" />
            <input name="court_name" required defaultValue="Federal Supreme Court" className="input-base !py-2 !text-xs" />
            <select name="court_level" required className="input-base !py-2 !text-xs">
              {(meta?.court_levels ?? []).map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input name="decision_date" type="date" className="input-base !py-2 !text-xs" />
              <select name="language" className="input-base !py-2 !text-xs">
                <option value="en">English</option>
                <option value="am">Amharic</option>
              </select>
            </div>
            <input name="subject" placeholder="Legal Subject" className="input-base !py-2 !text-xs" />
            <textarea name="summary" rows={2} placeholder="Case Summary" className="input-base !py-2 !text-xs" />
            <textarea name="judgment_text" rows={3} placeholder="Judgment Holding Text" className="input-base !py-2 !text-xs" />

            <div className="border-t border-navy/10 pt-2 space-y-2">
              <p className="text-[11px] font-bold uppercase text-navy/55">Link Statutory Provision (Optional)</p>
              <select name="ref_document_id" className="input-base !py-2 !text-xs">
                <option value="">None</option>
                {docs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
              <input name="ref_article" placeholder="Cited Article (e.g. Article 12)" className="input-base !py-2 !text-xs" />
            </div>

            <button type="submit" className="btn-primary w-full !py-2.5 !text-xs">
              Save Court Decision
            </button>
          </form>

          <div className="glass rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-bold text-navy">Imported Court Cases ({casesPage?.total ?? 0})</h2>
            {(casesPage?.items ?? []).length === 0 ? (
              <p className="text-xs text-navy/60">No authentic court decisions imported yet.</p>
            ) : (
              <div className="space-y-2.5">
                {casesPage!.items.map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-3 rounded-2xl bg-paper p-4 text-xs">
                    <div>
                      <p className="font-bold text-navy">{c.case_number} — {c.case_title}</p>
                      <p className="text-navy/60">{c.court_name} · {c.court_level}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => { await deleteCourtCase(c.id); await refreshAll(); }}
                      className="btn-secondary !py-1.5 !px-2.5 !text-xs text-clay"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === "categories" && (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <form onSubmit={handleCreateCategory} className="glass h-fit rounded-3xl p-5 space-y-3">
            <h2 className="text-base font-bold text-navy flex items-center gap-2">
              <FolderPlus className="h-4 w-4 text-gold" /> Add Bilingual Category
            </h2>
            <input name="slug" required pattern="^[a-z0-9-]+$" placeholder="slug (e.g. environmental-law)" className="input-base !py-2 !text-xs" />
            <input name="name_en" required placeholder="English Name" className="input-base !py-2 !text-xs" />
            <input name="name_am" required placeholder="Amharic Name (አማርኛ)" className="input-base !py-2 !text-xs" />
            <textarea name="description_en" rows={2} placeholder="English Description" className="input-base !py-2 !text-xs" />
            <button type="submit" className="btn-primary w-full !py-2 !text-xs">Create Category</button>
          </form>

          <div className="glass rounded-3xl p-5 space-y-2.5">
            {(meta?.categories ?? []).map((cat) => (
              <div key={cat.id} className="flex items-center justify-between rounded-2xl bg-paper p-3 text-xs">
                <div>
                  <p className="font-bold text-navy">{cat.name_en} / {cat.name_am}</p>
                  <p className="text-navy/55">{cat.slug} · {cat.document_count} docs</p>
                </div>
                <button
                  type="button"
                  onClick={async () => { await deleteCategory(cat.id); await refreshAll(); }}
                  className="btn-secondary !py-1 !px-2.5 !text-xs text-clay"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* USERS TAB */}
      {tab === "users" && (
        <div className="glass rounded-3xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy/10 text-navy/55 uppercase">
              <tr>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-semibold text-navy">{u.email}</td>
                  <td className="py-3 pr-4">{u.full_name || "—"}</td>
                  <td className="py-3 pr-4">
                    <select
                      disabled={!auth.isSuperAdmin}
                      value={u.role}
                      onChange={async (e) => {
                        try {
                          await updateAdminUser(u.id, { role: e.target.value });
                          await refreshAll();
                        } catch (ex) {
                          setErr(ex instanceof Error ? ex.message : "Failed to update role");
                        }
                      }}
                      className="rounded-lg border border-navy/15 bg-surface px-2 py-1 text-xs"
                    >
                      {["visitor", "user", "researcher", "admin", "super_admin"].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 pr-4">{u.is_active ? "Active" : "Suspended"}</td>
                  <td className="py-3">
                    {auth.isSuperAdmin && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateAdminUser(u.id, { is_active: !u.is_active });
                            await refreshAll();
                          } catch (ex) {
                            setErr(ex instanceof Error ? ex.message : "Update failed");
                          }
                        }}
                        className="btn-secondary !py-1 !px-2.5 !text-xs"
                      >
                        {u.is_active ? "Suspend" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PLANS & BILLING TAB */}
      {tab === "billing" && (
        <div className="space-y-6">
          {/* Manage Subscription Plans */}
          <div className="glass rounded-3xl p-5 space-y-3 overflow-x-auto">
            <h2 className="text-base font-bold text-navy">Subscription Tiers &amp; Feature Quotas</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-navy/10 text-navy/55 uppercase">
                <tr>
                  <th className="py-2 pr-4">Tier</th>
                  <th className="py-2 pr-4">ETB / mo</th>
                  <th className="py-2 pr-4">AI Qs / mo</th>
                  <th className="py-2 pr-4">Searches</th>
                  <th className="py-2 pr-4">Max Seats</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {adminPlans.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-bold text-navy">{p.name_en} ({p.code})</td>
                    <td className="py-2.5 pr-4 font-mono">{p.price_etb_monthly} ETB</td>
                    <td className="py-2.5 pr-4 font-mono">{p.ai_questions_limit < 0 ? "∞" : p.ai_questions_limit}</td>
                    <td className="py-2.5 pr-4 font-mono">{p.search_limit < 0 ? "∞" : p.search_limit}</td>
                    <td className="py-2.5 pr-4 font-mono">{p.max_seats}</td>
                    <td className="py-2.5">
                      {auth.isSuperAdmin && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateAdminPlan(p.id, { is_popular: !p.is_popular });
                            await refreshAll();
                          }}
                          className="btn-secondary !py-1 !px-2.5 !text-[11px]"
                        >
                          {p.is_popular ? "Unset Popular" : "Mark Popular"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Manage Payments (Telebirr / Chapa / Institutional PO) */}
          <div className="glass rounded-3xl p-5 space-y-3 overflow-x-auto">
            <h2 className="text-base font-bold text-navy">Payments &amp; Institutional Verification</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-navy/10 text-navy/55 uppercase">
                <tr>
                  <th className="py-2 pr-4">Tx Ref</th>
                  <th className="py-2 pr-4">User</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Provider</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {adminPayments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-2.5 pr-4 font-mono text-navy">{pay.tx_ref}</td>
                    <td className="py-2.5 pr-4">{pay.user_email || pay.user_id}</td>
                    <td className="py-2.5 pr-4 font-semibold">{pay.plan_name}</td>
                    <td className="py-2.5 pr-4 uppercase">{pay.provider}</td>
                    <td className="py-2.5 pr-4 font-mono">{pay.amount} {pay.currency}</td>
                    <td className="py-2.5 pr-4">
                      <span className={pay.status === "paid" ? "badge-green" : "badge-gold"}>{pay.status}</span>
                    </td>
                    <td className="py-2.5 flex gap-1.5">
                      {pay.status !== "paid" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateAdminPayment(pay.id, { status: "paid", admin_notes: "Verified by Admin" });
                            setMsg(`Approved payment ${pay.tx_ref}`);
                            await refreshAll();
                          }}
                          className="btn-teal !py-1 !px-2.5 !text-[11px]"
                        >
                          Approve
                        </button>
                      )}
                      {pay.status === "paid" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await updateAdminPayment(pay.id, { status: "refunded", admin_notes: "Refunded by Admin" });
                            setMsg(`Marked ${pay.tx_ref} refunded`);
                            await refreshAll();
                          }}
                          className="btn-secondary !py-1 !px-2.5 !text-[11px] text-clay"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Manage Subscriptions & Organizations */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass rounded-3xl p-5 space-y-3 overflow-x-auto">
              <h2 className="text-base font-bold text-navy">Active &amp; Recent Subscriptions</h2>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-navy/10 text-navy/55 uppercase">
                  <tr>
                    <th className="py-2 pr-3">Subscriber</th>
                    <th className="py-2 pr-3">Plan</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy/10">
                  {adminSubs.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 pr-3">{s.organization_name || s.user_email || s.id}</td>
                      <td className="py-2 pr-3 font-bold text-navy">{s.plan.name_en}</td>
                      <td className="py-2 pr-3">{s.status}</td>
                      <td className="py-2 flex gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateAdminSubscription(s.id, { extend_days: 30, status: "active" });
                            await refreshAll();
                          }}
                          className="btn-secondary !py-1 !px-2 !text-[11px]"
                        >
                          +30d
                        </button>
                        <select
                          value={s.plan.code}
                          onChange={async (e) => {
                            await updateAdminSubscription(s.id, { plan_code: e.target.value });
                            await refreshAll();
                          }}
                          className="rounded-lg border border-navy/15 bg-surface px-2 py-0.5 text-[11px]"
                        >
                          {adminPlans.map((pl) => (
                            <option key={pl.code} value={pl.code}>{pl.name_en}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="glass rounded-3xl p-5 space-y-3">
              <h2 className="text-base font-bold text-navy">Institutional Organizations ({adminOrgs.length})</h2>
              {adminOrgs.map((org) => (
                <div key={org.id} className="rounded-2xl bg-paper p-3 text-xs flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-navy">{org.name}</p>
                    <p className="text-navy/55">
                      {org.org_type} · {org.used_seats}/{org.seat_limit} seats · {org.private_documents_count} private docs
                    </p>
                  </div>
                  <span className="badge-teal">{org.license_domain || "Active"}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {tab === "audit" && (
        <div className="glass rounded-3xl p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy/10 text-navy/55 uppercase">
              <tr>
                <th className="py-2.5 pr-4">Time</th>
                <th className="py-2.5 pr-4">Actor</th>
                <th className="py-2.5 pr-4">Action</th>
                <th className="py-2.5 pr-4">Resource</th>
                <th className="py-2.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-4 whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</td>
                  <td className="py-2.5 pr-4">{l.actor_email || "system"}</td>
                  <td className="py-2.5 pr-4 font-mono text-navy">{l.action}</td>
                  <td className="py-2.5 pr-4">{l.resource_type} {l.resource_id ? `(${l.resource_id.slice(0, 8)})` : ""}</td>
                  <td className="py-2.5 font-mono">{l.ip_address || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SYSTEM CONFIG TAB */}
      {tab === "config" && config && (
        <div className="glass rounded-3xl p-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {Object.entries(config).map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-paper p-4">
              <p className="font-bold uppercase tracking-wider text-navy/50">{k.replace(/_/g, " ")}</p>
              <p className="mt-1 font-mono text-sm text-navy break-all">{String(v)}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
