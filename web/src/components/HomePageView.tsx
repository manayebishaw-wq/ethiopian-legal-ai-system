"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Cpu,
  Database,
  FileSearch,
  Gavel,
  Mail,
  Mic,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { fetchDocumentsPage, fetchMeta, searchDocuments } from "@/lib/api";
import { emptyFilters, type SearchResponse } from "@/lib/types";
import { HeroAnimatedBackdrop } from "./HeroAnimatedBackdrop";
import { EthiopianLegalSections } from "./EthiopianLegalSections";
import { useI18n } from "./Providers";
import { ResultCard } from "./ResultCard";
import { SearchBar } from "./SearchBar";
import { TypingHeadline } from "./TypingHeadline";
import { VoiceRecorderPanel } from "./VoiceRecorderPanel";

const EXAMPLE_QUERIES = [
  { en: "Federal Negarit Gazeta", am: "ፌዴራል ነጋሪት ጋዜጣ" },
  { en: "supreme court judgment", am: "ፌዴራል ጠቅላይ ፍርድ ቤት" },
  { en: "council of ministers regulation", am: "ሚኒስትሮች ምክር ቤት ደንብ" },
  { en: "Article 2", am: "አንቀጽ 2" },
];

export function HomePageView() {
  const { lang, t } = useI18n();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [quickResults, setQuickResults] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [showVoice, setShowVoice] = useState(false);

  const { data: meta } = useQuery({
    queryKey: ["meta"],
    queryFn: fetchMeta,
  });

  const { data: recentPage } = useQuery({
    queryKey: ["docs-recent-home"],
    queryFn: () => fetchDocumentsPage({ page: 1, pageSize: 6, sort: "newest" }),
  });

  const { data: popularPage } = useQuery({
    queryKey: ["docs-popular-home"],
    queryFn: () => fetchDocumentsPage({ page: 1, pageSize: 6, sort: "popular" }),
  });

  async function handleQuickSearch(q = query) {
    const clean = q.trim();
    if (clean.length < 2) return;
    setSearching(true);
    try {
      const res = await searchDocuments(clean, emptyFilters, 1, 6);
      setQuickResults(res);
    } catch {
      router.push(`/search?q=${encodeURIComponent(clean)}`);
    } finally {
      setSearching(false);
    }
  }

  const stats = meta?.stats;

  return (
    <div className="space-y-14">
      {/* ════════════════════════════════════════════════════════════════
          HERO WITH ANIMATED JUSTICE VIDEO FRAME
      ════════════════════════════════════════════════════════════════ */}
      <section className="relative overflow-hidden rounded-4xl bg-navy-deep min-h-[500px] sm:min-h-[540px] flex flex-col justify-end md:justify-center px-5 pt-32 pb-8 text-white shadow-card-lg sm:px-10 md:py-16 lg:px-14">
        <HeroAnimatedBackdrop />

        <div className="relative z-10 max-w-2xl space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-navy-deep/75 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gold backdrop-blur-sm">
            <Scale className="h-3.5 w-3.5" />
            <span>{t("brand")} · Ethiopian Legal Intelligence</span>
          </div>

          <TypingHeadline className="text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]" />

          <p className="max-w-xl text-sm sm:text-base leading-relaxed text-white/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
            {t("tagline")}
          </p>

          <div className="pt-2">
            <SearchBar
              query={query}
              darkSurface
              onQuery={setQuery}
              onSubmit={(override) => {
                const next = override ?? query;
                if (override) setQuery(override);
                void handleQuickSearch(next);
              }}
              onMic={() => setShowVoice((v) => !v)}
            />
          </div>

          {showVoice && (
            <div className="rounded-3xl border border-white/15 bg-white p-5 text-navy shadow-card-lg animate-fade-in">
              <VoiceRecorderPanel
                onCancel={() => setShowVoice(false)}
                onSearchTranscript={(transcript) => {
                  setQuery(transcript);
                  setShowVoice(false);
                  void handleQuickSearch(transcript);
                }}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-white/55 mr-1">Try:</span>
            {EXAMPLE_QUERIES.map((ex) => {
              const label = (ex as Record<string, string>)[lang] ?? ex.en;
              return (
                <button
                  key={ex.en}
                  type="button"
                  onClick={() => {
                    setQuery(label);
                    void handleQuickSearch(label);
                  }}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:border-gold hover:bg-gold/25"
                >
                  {label}
                </button>
              );
            })}
            <Link
              href="/search"
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
            >
              Advanced Search <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Instant Hero Results (when user searches right from home) */}
      {(searching || quickResults) && (
        <section className="space-y-4 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-navy">
              {searching ? "Searching Ethiopian legal database…" : `${t("results")} (${quickResults?.total_candidates ?? 0})`}
            </h2>
            {quickResults && (
              <div className="flex gap-2">
                <Link
                  href={`/search?q=${encodeURIComponent(quickResults.query)}`}
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  Full Search &amp; Filters
                </Link>
                <Link
                  href={`/assistant?q=${encodeURIComponent(quickResults.query)}`}
                  className="btn-teal !py-1.5 !px-3 !text-xs"
                >
                  <Bot className="h-3.5 w-3.5" /> Ask AI Assistant
                </Link>
              </div>
            )}
          </div>
          {quickResults && (
            <div className="space-y-4">
              {quickResults.results.length === 0 ? (
                <div className="glass rounded-3xl p-8 text-center text-sm text-navy/60">
                  {t("empty")}
                </div>
              ) : (
                quickResults.results.map((hit) => (
                  <ResultCard key={hit.chunk_id} hit={hit} query={quickResults.query} />
                ))
              )}

              {quickResults.suggestions && quickResults.suggestions.length > 0 && (
                <div className="glass rounded-3xl border border-teal/25 p-5 space-y-2.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-teal">
                    Suggested Codes, Proclamations &amp; Volumes
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickResults.suggestions.map((s, idx) => (
                      <button
                        key={`${s.text}-${idx}`}
                        type="button"
                        onClick={() => void handleQuickSearch(s.proclamation_number || s.text)}
                        className="rounded-full border border-navy/15 bg-surface px-3 py-1.5 text-xs font-medium text-navy hover:border-gold hover:text-gold transition"
                      >
                        {s.text}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ════════════════════════════════════════════════════════════════
          PLATFORM STATISTICS (REAL DATABASE RECORDS)
      ════════════════════════════════════════════════════════════════ */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Published Legal Documents",
            value: stats ? stats.total_published_documents.toLocaleString() : "—",
            icon: BookOpen,
            accent: "text-navy",
          },
          {
            label: "Indexed Legal Passages",
            value: stats ? stats.total_indexed_passages.toLocaleString() : "—",
            icon: Database,
            accent: "text-teal",
          },
          {
            label: "Court Decisions",
            value: stats ? stats.total_court_cases.toLocaleString() : "—",
            icon: Gavel,
            accent: "text-gold",
          },
          {
            label: "Legal Categories",
            value: stats ? stats.total_categories.toLocaleString() : "—",
            icon: ShieldCheck,
            accent: "text-navy",
          },
        ].map(({ label, value, icon: Icon, accent }) => (
          <div key={label} className="glass rounded-3xl p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-navy/55">{label}</p>
              <p className={`mt-1 text-3xl font-bold ${accent}`}>{value}</p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy/8 text-gold">
              <Icon className="h-6 w-6" />
            </span>
          </div>
        ))}
      </section>

      {/* ════════════════════════════════════════════════════════════════
          BROWSE BY LEGAL CATEGORY
      ════════════════════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Taxonomy</p>
            <h2 className="text-2xl font-bold text-navy">{t("browseCategories")}</h2>
          </div>
          <Link href="/categories" className="text-sm font-semibold text-teal hover:underline inline-flex items-center gap-1">
            All categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(meta?.categories ?? []).map((cat) => (
            <Link
              key={cat.id}
              href={`/documents?category=${encodeURIComponent(cat.slug)}`}
              className="glass card-hover rounded-3xl p-5 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="badge-gold">{cat.document_count} docs</span>
                  <ArrowRight className="h-4 w-4 text-navy/35" />
                </div>
                <h3 className="mt-3 text-base font-bold text-navy">
                  {lang === "am" ? cat.name_am : cat.name_en}
                </h3>
                <p className="mt-1 text-xs text-navy/60 line-clamp-2">
                  {lang === "am" ? cat.description_am : cat.description_en}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          7 ETHIOPIAN CODES, FEDERAL NEGARIT GAZETA & CASSATION VOLUMES
      ════════════════════════════════════════════════════════════════ */}
      <EthiopianLegalSections meta={meta ?? null} />

      {/* ════════════════════════════════════════════════════════════════
          POPULAR & RECENTLY PUBLISHED DOCUMENTS
      ════════════════════════════════════════════════════════════════ */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy">{t("popular")}</h2>
            <Link href="/documents?sort=popular" className="text-xs font-semibold text-teal hover:underline">
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {(popularPage?.items ?? []).slice(0, 4).map((doc) => (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                className="glass card-hover flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1.5 mb-1">
                    <span className="badge-navy">{doc.document_type}</span>
                    {doc.publication_year && <span className="badge-gold">{doc.publication_year}</span>}
                    {doc.is_demo && <span className="badge-gold">{t("sample")}</span>}
                  </div>
                  <p className="truncate text-sm font-bold text-navy">{doc.title}</p>
                  <p className="truncate text-xs text-navy/55">
                    {doc.proclamation_number || doc.institution || doc.source_filename}
                  </p>
                </div>
                <span className="text-xs font-semibold text-teal shrink-0">Read →</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-navy">{t("recent")}</h2>
            <Link href="/documents?sort=newest" className="text-xs font-semibold text-teal hover:underline">
              View all →
            </Link>
          </div>
          <div className="space-y-3">
            {(recentPage?.items ?? []).slice(0, 4).map((doc) => (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                className="glass card-hover flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap gap-1.5 mb-1">
                    <span className="badge-teal">{doc.language.toUpperCase()}</span>
                    {doc.publication_year && <span className="badge-navy">{doc.publication_year}</span>}
                    {doc.verification_status === "verified" && <span className="badge-green">verified</span>}
                  </div>
                  <p className="truncate text-sm font-bold text-navy">{doc.title}</p>
                  <p className="truncate text-xs text-navy/55">
                    {doc.institution || doc.document_type} · {doc.page_count} pp.
                  </p>
                </div>
                <span className="text-xs font-semibold text-gold shrink-0">Open →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          HOW THE PLATFORM WORKS
      ════════════════════════════════════════════════════════════════ */}
      <section className="glass rounded-4xl p-6 sm:p-10 space-y-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Architecture</p>
          <h2 className="mt-1 text-2xl font-bold text-navy">{t("howItWorks")}</h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "OCR & Article Chunking",
              desc: "PDFs and scanned gazettes are validated, OCR-processed in Amharic & English, and segmented along Article boundaries.",
              icon: Cpu,
            },
            {
              step: "02",
              title: "Hybrid Vector + Keyword",
              desc: "Combines pgvector HNSW semantic similarity with PostgreSQL full-text search, trigram matching, and citation reranking.",
              icon: FileSearch,
            },
            {
              step: "03",
              title: "Multilingual Voice Search",
              desc: "Whisper transcribes spoken English and Amharic queries with editable transcription preview prior to retrieval.",
              icon: Mic,
            },
            {
              step: "04",
              title: "Grounded RAG Citations",
              desc: "Every AI legal assistant answer links directly to verified articles, page numbers, and original PDF sources.",
              icon: Sparkles,
            },
          ].map(({ step, title, desc, icon: Icon }) => (
            <div key={step} className="rounded-3xl border border-navy/10 bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gold">{step}</span>
                <Icon className="h-5 w-5 text-teal" />
              </div>
              <h3 className="text-base font-bold text-navy">{title}</h3>
              <p className="text-xs leading-relaxed text-navy/65">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          ABOUT & CONTACT SECTION
      ════════════════════════════════════════════════════════════════ */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-3xl bg-navy-gradient p-8 text-white space-y-4 shadow-card-lg">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">About the Platform</p>
          <h2 className="text-2xl font-bold">Built for Ethiopian Legal Precision</h2>
          <p className="text-sm leading-relaxed text-white/75">
            Designed for lawyers, judges, law students, universities, government institutions, and citizens across Ethiopia. Every passage maintains page-level provenance and verification status.
          </p>
          <Link href="/about" className="btn-gold !py-2 !px-4 !text-xs">
            Read About Our Mission <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="glass rounded-3xl p-8 space-y-4 flex flex-col justify-between">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal">Institutional Support</p>
            <h2 className="text-2xl font-bold text-navy">Contribute Official Gazettes or Court Records</h2>
            <p className="text-sm leading-relaxed text-navy/65">
              Partner universities, courts, and legal aid clinics can contact administrators to submit authentic Ethiopian statutory and judicial collections.
            </p>
          </div>
          <div>
            <Link href="/contact" className="btn-primary !py-2.5 !px-5 !text-xs">
              <Mail className="h-4 w-4" /> Contact Platform Team
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
