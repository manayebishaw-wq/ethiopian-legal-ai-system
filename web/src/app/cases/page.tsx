"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, BookOpen, Calendar, Gavel, Search, Sparkles } from "lucide-react";
import { ApiError, deepCompareCases, fetchCaseDetail, fetchMeta, searchCases } from "@/lib/api";
import type { CaseDetail, SimilarCaseComparison } from "@/lib/types";
import { UpgradePromptCard } from "@/components/UpgradePromptCard";

export default function CasesPage({
  searchParams,
}: {
  searchParams?: { volume?: string };
}) {
  const [query, setQuery] = useState("");
  const [submittedQ, setSubmittedQ] = useState("");
  const [courtLevel, setCourtLevel] = useState("");
  const [volumeNumber, setVolumeNumber] = useState(searchParams?.volume || "");
  const [language, setLanguage] = useState("");
  const [page, setPage] = useState(1);
  const [selectedCase, setSelectedCase] = useState<CaseDetail | null>(null);
  const [deepComps, setDeepComps] = useState<SimilarCaseComparison[] | null>(null);
  const [compareErr, setCompareErr] = useState<unknown>(null);
  const [comparing, setComparing] = useState(false);

  const { data: meta } = useQuery({ queryKey: ["meta"], queryFn: fetchMeta });
  const { data, isLoading, error } = useQuery({
    queryKey: ["cases", submittedQ, courtLevel, volumeNumber, language, page],
    queryFn: () =>
      searchCases({
        query: submittedQ,
        court_level: courtLevel || undefined,
        volume_number: volumeNumber || undefined,
        language: language || undefined,
        page,
        page_size: 20,
      }),
  });

  async function openDetail(id: string) {
    setDeepComps(null);
    setCompareErr(null);
    try {
      const detail = await fetchCaseDetail(id);
      setSelectedCase(detail);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Judicial Retrieval</p>
          <h1 className="mt-1 text-3xl font-bold text-navy">Ethiopian Court Case Retrieval</h1>
          <p className="mt-1 text-sm text-navy/65">
            Dedicated judicial decision search separated from legislative proclamations, linking judgments to cited statutory articles.
          </p>
        </div>
      </div>

      {/* Case Search Bar & Filters */}
      <div className="glass rounded-3xl p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSubmittedQ(query.trim());
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
            <input
              className="input-base pl-10"
              placeholder="Search by case number, court name, subject, or judgment summary…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary">
            Search Cases
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            className="input-base !py-2 !text-xs"
            value={courtLevel}
            onChange={(e) => { setCourtLevel(e.target.value); setPage(1); }}
          >
            <option value="">All court levels</option>
            {(meta?.court_levels ?? []).map((lvl) => (
              <option key={lvl} value={lvl}>{lvl}</option>
            ))}
          </select>

          <select
            className="input-base !py-2 !text-xs"
            value={volumeNumber}
            onChange={(e) => { setVolumeNumber(e.target.value); setPage(1); }}
          >
            <option value="">All Cassation Volumes (Vol. 1–26)</option>
            {Array.from({ length: 26 }, (_, i) => `Vol. ${i + 1}`).map((vol) => (
              <option key={vol} value={vol}>Cassation {vol}</option>
            ))}
          </select>

          <select
            className="input-base !py-2 !text-xs"
            value={language}
            onChange={(e) => { setLanguage(e.target.value); setPage(1); }}
          >
            <option value="">All languages</option>
            <option value="en">English</option>
            <option value="am">Amharic</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setCourtLevel("Federal Supreme Court Cassation Division");
              setPage(1);
            }}
            className="btn-secondary !py-1.5 !px-3 !text-xs"
          >
            Cassation Division Precedents
          </button>
          <Link href="/documents?category=cassation-decisions" className="btn-secondary !py-1.5 !px-3 !text-xs">
            Indexed Cassation Guides &amp; PDFs
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-clay/30 bg-clay/10 p-4 text-sm text-clay">
          {error instanceof Error ? error.message : "Failed to query court cases"}
        </div>
      )}

      {data && !data.collection_populated && (
        <div className="glass rounded-3xl border border-gold/35 p-8 text-center space-y-4">
          <Gavel className="h-12 w-12 text-gold mx-auto" />
          <h2 className="text-xl font-bold text-navy">Court Decision Collection Not Yet Populated</h2>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-navy/70">
            {data.notice}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/admin" className="btn-primary !text-xs">
              Import Authentic Court Decisions (Admin)
            </Link>
            <Link href="/documents" className="btn-secondary !text-xs">
              Browse Statutory Legislation
            </Link>
          </div>
        </div>
      )}

      {isLoading && <div className="h-44 shimmer rounded-3xl" />}

      {data && data.items.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
          <div className="space-y-3">
            {data.items.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => void openDetail(c.id)}
                className="glass card-hover w-full rounded-3xl p-5 text-left space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge-navy font-mono">{c.case_number}</span>
                  {c.volume_number && <span className="badge-gold">{c.volume_number}</span>}
                  <span className="badge-gold">{c.court_level}</span>
                  <span className="badge-teal">{c.language.toUpperCase()}</span>
                </div>
                <h2 className="text-base font-bold text-navy">{c.case_title}</h2>
                <p className="text-xs text-navy/60">
                  {c.court_name}
                  {c.decision_date ? ` · Decided ${c.decision_date}` : ""}
                </p>
                {c.summary && <p className="text-xs text-navy/75 line-clamp-2">{c.summary}</p>}
              </button>
            ))}
          </div>

          <aside className="glass h-fit rounded-3xl p-5 space-y-4">
            {selectedCase ? (
              <>
                <div className="space-y-1">
                  <span className="badge-gold font-mono">{selectedCase.case_number}</span>
                  <h3 className="text-lg font-bold text-navy">{selectedCase.case_title}</h3>
                  <p className="text-xs text-navy/60">
                    {selectedCase.court_name} ({selectedCase.court_level})
                  </p>
                  {selectedCase.decision_date && (
                    <p className="inline-flex items-center gap-1 text-xs text-navy/55">
                      <Calendar className="h-3.5 w-3.5" /> {selectedCase.decision_date}
                    </p>
                  )}
                </div>

                {selectedCase.summary && (
                  <div className="rounded-2xl bg-paper p-3 text-xs leading-relaxed text-navy/85">
                    {selectedCase.summary}
                  </div>
                )}

                {selectedCase.judgment_text && (
                  <div className="max-h-60 overflow-y-auto rounded-2xl border border-navy/10 p-3 text-xs leading-relaxed text-navy/80 whitespace-pre-wrap">
                    {selectedCase.judgment_text}
                  </div>
                )}

                <div className="space-y-2 border-t border-navy/10 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-gold">
                      Deep Precedent Comparison
                    </p>
                    <button
                      type="button"
                      disabled={comparing}
                      onClick={async () => {
                        setComparing(true);
                        setCompareErr(null);
                        try {
                          setDeepComps(await deepCompareCases(selectedCase.id, 6));
                        } catch (e) {
                          setCompareErr(e);
                        } finally {
                          setComparing(false);
                        }
                      }}
                      className="btn-gold !py-1.5 !px-3 !text-[11px]"
                    >
                      <Sparkles className="h-3 w-3" />
                      {comparing ? "Comparing…" : "Compare Precedents (Pro+)"}
                    </button>
                  </div>

                  {compareErr instanceof ApiError && compareErr.status === 402 ? (
                    <UpgradePromptCard error={compareErr} />
                  ) : compareErr ? (
                    <p className="text-xs text-clay">
                      {compareErr instanceof Error ? compareErr.message : String(compareErr)}
                    </p>
                  ) : null}

                  {deepComps && deepComps.length > 0 && (
                    <div className="space-y-2">
                      {deepComps.map((item) => (
                        <div key={item.case.id} className="rounded-2xl border border-navy/10 bg-paper p-3 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-navy">{item.case.case_number}</span>
                            <span className="badge-teal">{Math.round(item.similarity_score * 100)}% match</span>
                          </div>
                          {item.similarities.map((s) => (
                            <p key={s} className="text-teal">+ {s}</p>
                          ))}
                          {item.differences.map((d) => (
                            <p key={d} className="text-gold">- {d}</p>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-2 border-t border-navy/10 pt-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold">
                    Referenced Legal Provisions
                  </p>
                  {selectedCase.references.length === 0 ? (
                    <p className="text-xs text-navy/50">No statutory references linked.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {selectedCase.references.map((ref) => (
                        <li key={ref.id} className="text-xs">
                          <Link
                            href={`/documents/${ref.document_id}`}
                            className="inline-flex items-center gap-1.5 font-semibold text-teal hover:underline"
                          >
                            <BookOpen className="h-3.5 w-3.5" />
                            {ref.document_title}
                            {ref.article_number ? ` (${ref.article_number})` : ""}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-xs text-navy/55">
                <AlertCircle className="h-6 w-6 text-gold" />
                <p>Select a court case to view its judgment details and linked statutory articles.</p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
