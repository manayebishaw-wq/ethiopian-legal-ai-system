"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { addBookmark, analyzeDocument, apiBase, ApiError, fetchDocument, fetchDocumentPage, fileUrl } from "@/lib/api";
import type { Chunk, DocumentAnalysis, LegalDocument, PageViewResponse } from "@/lib/types";
import { useAuth, useI18n } from "@/components/Providers";
import { UpgradePromptCard } from "@/components/UpgradePromptCard";

function Highlight({ content, query }: { content: string; query: string }) {
  if (!query.trim()) return <>{content}</>;
  const tokens = Array.from(
    new Set((query.match(/[\w\u1200-\u137F]+/gu) ?? []).filter((w) => w.length >= 2)),
  ).slice(0, 8);
  if (!tokens.length) return <>{content}</>;
  const escaped = tokens.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  const exact = new RegExp(`^(?:${escaped.join("|")})$`, "i");
  return (
    <>
      {content.split(pattern).map((part, idx) =>
        exact.test(part) ? (
          <mark key={idx} className="rounded bg-gold/30 px-0.5 font-semibold text-navy not-italic">
            {part}
          </mark>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </>
  );
}

export default function DocumentReaderPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const auth = useAuth();

  const initialPage = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const initialQuery = searchParams.get("q") || "";

  const [doc, setDoc] = useState<LegalDocument | null>(null);
  const [pageNum, setPageNum] = useState(initialPage);
  const [jumpInput, setJumpInput] = useState(String(initialPage));
  const [pageData, setPageData] = useState<PageViewResponse | null>(null);
  const [highlight, setHighlight] = useState(initialQuery);
  const [zoom, setZoom] = useState(100);
  const [fullscreen, setFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<"split" | "pdf" | "text">("split");
  const [bookmarked, setBookmarked] = useState(false);
  const [analysis, setAnalysis] = useState<DocumentAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisErr, setAnalysisErr] = useState<unknown>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params.id) return;
    fetchDocument(params.id)
      .then((d) => {
        setDoc(d);
        const clamped = Math.min(Math.max(initialPage, 1), Math.max(d.page_count, 1));
        setPageNum(clamped);
        setJumpInput(String(clamped));
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Document not found"));
  }, [params.id, initialPage]);

  useEffect(() => {
    if (!doc) return;
    fetchDocumentPage(doc.id, pageNum)
      .then(setPageData)
      .catch(() => setPageData(null));
  }, [doc, pageNum]);

  async function onBookmark() {
    if (!doc || !auth.email) return;
    try {
      await addBookmark({ document_id: doc.id });
      setBookmarked(true);
    } catch {
      // ignore duplicate error
    }
  }

  function goToPage(target: number) {
    if (!doc) return;
    const total = Math.max(doc.page_count, 1);
    const clamped = Math.min(Math.max(target, 1), total);
    setPageNum(clamped);
    setJumpInput(String(clamped));
  }

  if (error) {
    return (
      <div className="glass rounded-3xl p-12 text-center space-y-4">
        <p className="text-lg font-bold text-clay">{error}</p>
        <Link href="/documents" className="btn-secondary">
          ← Back to Documents
        </Link>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="space-y-4">
        <div className="h-44 shimmer rounded-3xl" />
        <div className="h-96 shimmer rounded-3xl" />
      </div>
    );
  }

  const totalPages = Math.max(doc.page_count, 1);
  const chunks: Chunk[] = doc.chunks ?? [];
  const articleList = Array.from(
    new Map(
      chunks
        .filter((c) => c.article_number)
        .map((c) => [`${c.article_number}-${c.page_number}`, { label: c.article_number!, page: c.page_number }]),
    ).values(),
  );
  const pdfSrc = doc.download_url ? `${fileUrl(doc.download_url)}#page=${pageNum}` : "";
  const isPdf = doc.source_filename.toLowerCase().endsWith(".pdf");

  return (
    <div className={`space-y-6 ${fullscreen ? "fixed inset-0 z-50 overflow-y-auto bg-paper p-4 sm:p-6" : ""}`}>
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center justify-between gap-2 text-xs text-navy/55">
        <div className="flex items-center gap-2">
          <Link href="/" className="hover:text-navy">Home</Link>
          <span>/</span>
          <Link href="/documents" className="hover:text-navy">Documents</Link>
          <span>/</span>
          <span className="truncate max-w-sm text-navy font-semibold">{doc.title}</span>
        </div>
        <button
          type="button"
          onClick={() => setFullscreen((v) => !v)}
          className="btn-secondary !py-1.5 !px-3 !text-xs"
        >
          {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          {fullscreen ? "Exit Fullscreen" : "Fullscreen Reader"}
        </button>
      </nav>

      {/* Metadata Header Card */}
      <header className="glass rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            <span className="badge-navy">{doc.document_type}</span>
            {doc.publication_year && <span className="badge-gold">{doc.publication_year}</span>}
            <span className="badge-teal">{doc.language.toUpperCase()}</span>
            {doc.verification_status === "verified" ? (
              <span className="badge-green">
                <CheckCircle2 className="h-3 w-3" /> Verified
              </span>
            ) : (
              <span className="badge-gold">{doc.verification_status}</span>
            )}
            {doc.is_demo && <span className="badge-gold">Sample Record</span>}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={analyzing}
              onClick={async () => {
                setAnalyzing(true);
                setAnalysisErr(null);
                try {
                  setAnalysis(await analyzeDocument(doc.id));
                } catch (e) {
                  setAnalysisErr(e);
                } finally {
                  setAnalyzing(false);
                }
              }}
              className="btn-gold !py-2 !px-3.5 !text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {analyzing ? "Analyzing…" : "AI Document Analysis (Premium+)"}
            </button>
            {auth.email && (
              <button
                type="button"
                onClick={onBookmark}
                disabled={bookmarked}
                className="btn-secondary !py-2 !px-3.5 !text-xs"
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? "fill-gold text-gold" : ""}`} />
                {bookmarked ? t("savedBookmark") : t("saveBookmark")}
              </button>
            )}
            {doc.download_url && (
              <a href={fileUrl(doc.download_url)} download className="btn-primary !py-2 !px-3.5 !text-xs">
                <Download className="h-3.5 w-3.5" /> Download Original
              </a>
            )}
          </div>
        </div>

        <h1 className="text-2xl font-bold text-navy sm:text-3xl">{doc.title}</h1>

        <dl className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4 border-t border-navy/10 pt-4">
          <div>
            <dt className="font-bold uppercase tracking-wide text-navy/45">Number</dt>
            <dd className="mt-0.5 font-mono text-navy">{doc.proclamation_number || "—"}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wide text-navy/45">Institution</dt>
            <dd className="mt-0.5 text-navy">{doc.institution || "—"}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wide text-navy/45">Status</dt>
            <dd className="mt-0.5 text-navy">{doc.amendment_status} · {doc.repeal_status}</dd>
          </div>
          <div>
            <dt className="font-bold uppercase tracking-wide text-navy/45">Pages / Extraction</dt>
            <dd className="mt-0.5 text-navy">
              {doc.page_count} pp. ({doc.extraction_method || "indexed"})
            </dd>
          </div>
          {(doc.volume_number || doc.gazette_issue) && (
            <div>
              <dt className="font-bold uppercase tracking-wide text-navy/45">Volume / Gazette Issue</dt>
              <dd className="mt-0.5 font-mono text-navy">
                {[doc.volume_number, doc.gazette_issue].filter(Boolean).join(" · ")}
              </dd>
            </div>
          )}
          {doc.effective_date_rule && (
            <div className="sm:col-span-2 lg:col-span-3">
              <dt className="font-bold uppercase tracking-wide text-navy/45">Commencement / Effective Clause</dt>
              <dd className="mt-0.5 text-teal font-medium">{doc.effective_date_rule}</dd>
            </div>
          )}
        </dl>

        {doc.notice && (
          <div className="rounded-2xl border border-gold/35 bg-gold/10 px-4 py-2.5 text-xs text-navy/85">
            ℹ {doc.notice}
          </div>
        )}

        {analysisErr instanceof ApiError && analysisErr.status === 402 ? (
          <UpgradePromptCard error={analysisErr} />
        ) : analysisErr ? (
          <div className="rounded-2xl border border-clay/30 bg-clay/10 px-4 py-2.5 text-xs text-clay">
            {analysisErr instanceof Error ? analysisErr.message : String(analysisErr)}
          </div>
        ) : null}

        {analysis && (
          <div className="rounded-2xl border border-teal/35 bg-teal/5 p-4 space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-teal">
              AI Document Analysis · {analysis.amendment_status} · {analysis.repeal_status}
            </p>
            <div className="whitespace-pre-wrap leading-relaxed text-navy/90">{analysis.summary}</div>
            {analysis.key_articles.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {analysis.key_articles.map((art) => (
                  <span key={art} className="badge-navy">{art}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </header>

      {/* Reader Controls Toolbar */}
      <div className="glass rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => goToPage(pageNum - 1)}
            className="btn-secondary !py-1.5 !px-2.5 !text-xs"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              goToPage(Number(jumpInput) || 1);
            }}
            className="flex items-center gap-1.5 text-xs"
          >
            <span className="text-navy/60">Page</span>
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              className="w-14 rounded-lg border border-navy/20 bg-surface px-2 py-1 text-center font-semibold text-navy"
            />
            <span className="text-navy/60">of {totalPages}</span>
          </form>
          <button
            type="button"
            disabled={pageNum >= totalPages}
            onClick={() => goToPage(pageNum + 1)}
            className="btn-secondary !py-1.5 !px-2.5 !text-xs"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-navy/40" />
            <input
              type="text"
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              placeholder="Highlight terms…"
              className="rounded-xl border border-navy/15 bg-surface pl-8 pr-3 py-1.5 text-xs text-navy w-44"
            />
          </div>

          <div className="flex items-center rounded-xl border border-navy/15 bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(75, z - 15))}
              className="p-1.5 text-navy/70 hover:text-navy"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-xs font-semibold text-navy">{zoom}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(160, z + 15))}
              className="p-1.5 text-navy/70 hover:text-navy"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex rounded-xl border border-navy/15 bg-surface p-0.5 text-xs">
            {(["split", "pdf", "text"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`rounded-lg px-2.5 py-1 font-semibold capitalize ${
                  viewMode === mode ? "bg-navy-solid text-white" : "text-navy/65"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Reader Grid: Articles Sidebar + Viewer */}
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        {/* Article References & Checksum */}
        <aside className="space-y-4">
          <div className="glass rounded-3xl p-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-gold">Article Index</p>
            {articleList.length === 0 ? (
              <p className="text-xs text-navy/50">No numbered articles detected.</p>
            ) : (
              <ul className="space-y-1 max-h-80 overflow-y-auto">
                {articleList.map((a, i) => (
                  <li key={`${a.label}-${i}`}>
                    <button
                      type="button"
                      onClick={() => goToPage(a.page)}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs ${
                        pageNum === a.page
                          ? "bg-navy-solid text-white font-semibold"
                          : "text-navy/75 hover:bg-navy/5"
                      }`}
                    >
                      <span className="truncate">{a.label}</span>
                      <span className="opacity-65">p.{a.page}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="glass rounded-3xl p-4 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-navy/50">{t("hash")}</p>
            <p className="break-all font-mono text-[10px] text-navy/65">{doc.document_checksum}</p>
          </div>
        </aside>

        {/* Split / PDF / Text View */}
        <div className={`grid gap-6 ${viewMode === "split" ? "xl:grid-cols-2" : "grid-cols-1"}`}>
          {(viewMode === "split" || viewMode === "pdf") && (
            <div className="glass rounded-3xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-navy/60">
                  Original Document Preview (Page {pageNum})
                </p>
                {doc.download_url && (
                  <a
                    href={fileUrl(doc.download_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
                  >
                    Open tab <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>

              {pageData?.image_available ? (
                <div className="overflow-auto rounded-2xl border border-navy/10 bg-white max-h-[680px]">
                  <img
                    src={`${apiBase()}/api/v1/documents/${doc.id}/pages/${pageNum}/image`}
                    alt={`${doc.title} page ${pageNum}`}
                    style={{ width: `${zoom}%`, maxWidth: "none" }}
                    className="mx-auto block"
                  />
                </div>
              ) : isPdf && pdfSrc ? (
                <iframe
                  title={doc.title}
                  src={pdfSrc}
                  className="h-[640px] w-full rounded-2xl border border-navy/10 bg-white"
                />
              ) : (
                <div className="rounded-2xl border border-navy/10 bg-paper p-5 text-xs text-navy/65">
                  Source file is a text/structured record. View extracted passages alongside.
                </div>
              )}
            </div>
          )}

          {(viewMode === "split" || viewMode === "text") && (
            <div className="glass rounded-3xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-navy/10 pb-3">
                <p className="text-xs font-bold uppercase tracking-wider text-gold">
                  Extracted Text — Page {pageNum}
                </p>
                <span className="text-[11px] text-navy/50">
                  {pageData?.chunks?.length ?? 0} passage(s) on this page
                </span>
              </div>

              <div
                style={{ fontSize: `${Math.round((14 * zoom) / 100)}px` }}
                className="max-h-[620px] overflow-y-auto whitespace-pre-wrap leading-7 text-navy/90 pr-1"
              >
                {pageData?.text ? (
                  <Highlight content={pageData.text} query={highlight} />
                ) : (
                  chunks
                    .filter((c) => c.page_number === pageNum)
                    .map((c) => (
                      <div key={c.id} className="mb-4 pb-4 border-b border-navy/10 last:border-0">
                        {c.article_number && <p className="badge-gold mb-2">{c.article_number}</p>}
                        <p>
                          <Highlight content={c.content} query={highlight} />
                        </p>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Documents */}
      {(doc.related_documents?.length ?? 0) > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-lg font-bold text-navy">Related Legal Documents</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {doc.related_documents!.map((rel) => (
              <Link key={rel.id} href={`/documents/${rel.id}`} className="glass card-hover rounded-2xl p-4 space-y-1.5">
                <span className="badge-navy">{rel.document_type}</span>
                <p className="line-clamp-2 text-sm font-bold text-navy">{rel.title}</p>
                <p className="text-xs text-navy/55">{rel.proclamation_number || rel.publication_year || ""}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
