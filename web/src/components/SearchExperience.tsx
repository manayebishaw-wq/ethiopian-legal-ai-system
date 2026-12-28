"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Bot, ChevronLeft, ChevronRight, Lock, Mic, Sparkles, X } from "lucide-react";
import { ApiError, composeBrief, fetchMeta, fetchMySubscription, searchDocuments } from "@/lib/api";
import type { Filters as FilterState, SearchResponse } from "@/lib/types";
import { emptyFilters } from "@/lib/types";
import { Filters } from "./Filters";
import { useAuth, useI18n } from "./Providers";
import { ResultCard } from "./ResultCard";
import { SearchBar } from "./SearchBar";
import { UpgradePromptCard } from "./UpgradePromptCard";
import { VoiceRecorderPanel } from "./VoiceRecorderPanel";

export function SearchExperience({
  initialQuery = "",
  initialCategory = "",
  initialType = "",
  initialVolume = "",
}: {
  initialQuery?: string;
  initialCategory?: string;
  initialType?: string;
  initialVolume?: string;
}) {
  const { t } = useI18n();
  const auth = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState<FilterState>({
    ...emptyFilters,
    category: initialCategory,
    document_type: initialType,
    volume: initialVolume,
  });
  const [page, setPage] = useState(1);
  const [response, setResponse] = useState<SearchResponse | null>(null);
  const [brief, setBrief] = useState("");
  const [briefModel, setBriefModel] = useState("");
  const [briefLoading, setBriefLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [showVoice, setShowVoice] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);

  const { data: meta } = useQuery({
    queryKey: ["meta"],
    queryFn: fetchMeta,
  });

  const { data: subStatus } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: fetchMySubscription,
    enabled: Boolean(auth.email),
  });

  useEffect(() => {
    if (initialQuery.trim().length >= 2) {
      void runSearch(initialQuery, 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runSearch(q = query, targetPage = 1, activeFilters = filters) {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setError(new Error("Enter at least 2 characters to search."));
      return;
    }
    setLoading(true);
    setError(null);
    setBrief("");
    setPage(targetPage);
    try {
      const res = await searchDocuments(trimmed, activeFilters, targetPage, 10);
      setResponse(res);
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (err) {
      setResponse(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function onGenerateBrief() {
    if (!response) return;
    setBriefLoading(true);
    setError(null);
    try {
      const ans = await composeBrief(response.query, filters);
      setBrief(ans.answer);
      setBriefModel(ans.used_model);
    } catch (err) {
      setError(err);
    } finally {
      setBriefLoading(false);
    }
  }

  const totalPages = response ? Math.max(1, Math.ceil((response.total_candidates || 0) / (response.limit || 10))) : 1;

  return (
    <div className="space-y-6">
      {/* Search Card */}
      <div className="glass rounded-3xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Hybrid Legal Search</p>
            <h1 className="text-2xl font-bold text-navy sm:text-3xl">{t("product")}</h1>
          </div>
          <button
            type="button"
            onClick={() => setShowVoice((v) => !v)}
            className="btn-secondary !py-2 !px-3.5 !text-xs"
          >
            <Mic className="h-4 w-4 text-teal" />
            {t("voice")}
          </button>
        </div>

        <SearchBar
          query={query}
          onQuery={setQuery}
          onSubmit={(override) => {
            const nextQ = override ?? query;
            if (override) setQuery(override);
            void runSearch(nextQ, 1);
          }}
          onMic={() => setShowVoice((v) => !v)}
        />

        {/* Search Method Tier Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold uppercase tracking-wide text-navy/55 mr-1">Method:</span>
            {[
              { id: "basic", label: "Basic Keyword (Free)", locked: false },
              {
                id: "advanced",
                label: "Advanced AI & Cross-Lingual (Premium+)",
                locked: Boolean(subStatus && !subStatus.is_admin_bypass && !subStatus.plan.features_json?.advanced_search),
              },
              {
                id: "custom_ai",
                label: "Enterprise Custom AI (Enterprise)",
                locked: Boolean(subStatus && !subStatus.is_admin_bypass && !subStatus.plan.features_json?.custom_ai_search),
              },
            ].map((mode) => {
              const active = filters.search_mode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    const nextScope: FilterState["collection_scope"] =
                      mode.id === "custom_ai" ? "all" : "public";
                    const next: FilterState = {
                      ...filters,
                      search_mode: mode.id as FilterState["search_mode"],
                      collection_scope: nextScope,
                    };
                    setFilters(next);
                    if (query.trim().length >= 2) void runSearch(query, 1, next);
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-semibold transition ${
                    active
                      ? "border-navy-solid bg-navy-solid text-white"
                      : "border-navy/15 bg-surface text-navy/75 hover:border-gold/50"
                  }`}
                >
                  {mode.locked && <Lock className="h-3 w-3 text-gold" />}
                  {mode.label}
                </button>
              );
            })}
          </div>
          {subStatus && (
            <Link href="/dashboard/billing" className="text-[11px] font-semibold text-teal hover:underline">
              Plan: {subStatus.plan.name_en} →
            </Link>
          )}
        </div>

        {showVoice && (
          <div className="rounded-2xl border border-navy/15 bg-paper/70 p-4 animate-fade-in">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wide text-navy/60">
                Whisper Multilingual Voice Query
              </span>
              <button type="button" onClick={() => setShowVoice(false)} className="text-navy/50 hover:text-navy">
                <X className="h-4 w-4" />
              </button>
            </div>
            <VoiceRecorderPanel
              onCancel={() => setShowVoice(false)}
              onSearchTranscript={(transcript) => {
                setQuery(transcript);
                setShowVoice(false);
                void runSearch(transcript, 1);
              }}
            />
          </div>
        )}
      </div>

      {/* Filters */}
      <Filters
        filters={filters}
        meta={meta ?? null}
        onChange={(next) => {
          setFilters(next);
          if (query.trim().length >= 2) {
            void runSearch(query, 1, next);
          }
        }}
      />

      {meta && meta.demo_count > 0 && (
        <div className="rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3 text-xs sm:text-sm text-navy/85">
          {t("demo")}
        </div>
      )}

      {error instanceof ApiError && error.status === 402 ? (
        <UpgradePromptCard error={error} />
      ) : error ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-clay/30 bg-clay/10 p-4 text-sm text-clay">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>{error instanceof Error ? error.message : String(error)}</p>
        </div>
      ) : null}

      {loading && (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 shimmer rounded-3xl" />
          ))}
        </div>
      )}

      {response && !loading && (
        <section ref={resultsRef} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-bold text-navy">{t("results")}</h2>
              <span className="badge-navy">{response.total_candidates} matches</span>
              <span className="badge-teal">{response.language.toUpperCase()}</span>
              <span className="text-xs text-navy/45">{response.took_ms}ms</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onGenerateBrief}
                disabled={briefLoading || response.results.length === 0}
                className="btn-secondary !py-2 !px-3.5 !text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                {briefLoading ? "Synthesizing…" : "Grounded Brief"}
              </button>
              <Link
                href={`/assistant?q=${encodeURIComponent(response.query)}`}
                className="btn-teal !py-2 !px-3.5 !text-xs"
              >
                <Bot className="h-3.5 w-3.5" />
                {t("brief")}
              </Link>
            </div>
          </div>

          {response.low_confidence && (
            <div className="rounded-2xl border border-gold/35 bg-gold/10 px-4 py-3 text-xs sm:text-sm text-navy/85">
              {t("low")}
            </div>
          )}

          {brief && (
            <div className="glass rounded-3xl border border-gold/35 p-6 space-y-2 animate-fade-up">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-gold">
                  Grounded Legal Summary ({briefModel})
                </p>
              </div>
              <div className="whitespace-pre-wrap text-sm leading-7 text-navy/90">{brief}</div>
            </div>
          )}

          {response.results.length === 0 ? (
            <div className="glass rounded-3xl p-8 text-center text-sm text-navy/65">
              {t("empty")}
            </div>
          ) : (
            <div className="space-y-4">
              {response.results.map((hit) => (
                <ResultCard key={hit.chunk_id} hit={hit} query={response.query} />
              ))}
            </div>
          )}

          {response.suggestions && response.suggestions.length > 0 && (
            <div className="glass rounded-3xl border border-teal/25 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-teal">
                  System Legal Suggestions &amp; Related References
                </p>
                <span className="text-[11px] text-navy/55">
                  The proclamation shall come into force on the date of publication in the Federal Negarit Gazeta.
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {response.suggestions.map((s, idx) => (
                  <div
                    key={`${s.text}-${idx}`}
                    className="rounded-2xl border border-navy/10 bg-surface p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="badge-navy">{s.kind}</span>
                        <span className={s.indexed === false ? "badge-gold" : "badge-teal"}>
                          {s.indexed === false ? "Official Reference (PDF Pending)" : "Indexed Full Text"}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-navy">{s.text}</p>
                      {s.volume_number && (
                        <p className="text-[11px] font-mono text-navy/60">Volume: {s.volume_number}</p>
                      )}
                      {s.effective_clause && (
                        <p className="text-[11px] text-teal">{s.effective_clause}</p>
                      )}
                      {s.note && <p className="text-[11px] text-navy/55">{s.note}</p>}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const nextQ = s.proclamation_number || s.text;
                          setQuery(nextQ);
                          void runSearch(nextQ, 1);
                        }}
                        className="btn-secondary !py-1 !px-2.5 !text-[11px]"
                      >
                        Search Reference
                      </button>
                      {s.volume_number && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextFilters = { ...filters, volume: s.volume_number || "" };
                            setFilters(nextFilters);
                            void runSearch(s.proclamation_number || s.text, 1, nextFilters);
                          }}
                          className="btn-secondary !py-1 !px-2.5 !text-[11px]"
                        >
                          Filter by {s.volume_number}
                        </button>
                      )}
                      {s.document_id && (
                        <Link
                          href={`/documents/${s.document_id}`}
                          className="btn-primary !py-1 !px-2.5 !text-[11px]"
                        >
                          Open Document
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => void runSearch(response.query, page - 1)}
                className="btn-secondary !py-2 !px-3 !text-xs"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <span className="text-xs font-semibold text-navy/70">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => void runSearch(response.query, page + 1)}
                className="btn-secondary !py-2 !px-3 !text-xs"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
