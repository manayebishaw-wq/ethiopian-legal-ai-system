"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, FileText, Search } from "lucide-react";
import { fetchDocumentsPage, fetchMeta } from "@/lib/api";
import { docTypeIcon, docTypeLabel, documentTypeOptions } from "@/lib/documentTypes";
import { useI18n } from "./Providers";

export function DocumentsCatalogView({
  initialCategory = "",
  initialSort = "newest",
  initialType = "",
  initialVolume = "",
}: {
  initialCategory?: string;
  initialSort?: string;
  initialType?: string;
  initialVolume?: string;
}) {
  const { lang, t } = useI18n();
  const [q, setQ] = useState("");
  const [submittedQ, setSubmittedQ] = useState("");
  const [docType, setDocType] = useState(initialType);
  const [category, setCategory] = useState(initialCategory);
  const [docLang, setDocLang] = useState("");
  const [institution, setInstitution] = useState("");
  const [volume, setVolume] = useState(initialVolume);
  const [yearFrom, setYearFrom] = useState("");
  const [yearTo, setYearTo] = useState("");
  const [sort, setSort] = useState(initialSort || "newest");
  const [page, setPage] = useState(1);

  const { data: meta } = useQuery({ queryKey: ["meta"], queryFn: fetchMeta });
  const { data, isLoading, error } = useQuery({
    queryKey: ["documents", page, submittedQ, docType, category, docLang, institution, volume, yearFrom, yearTo, sort],
    queryFn: () =>
      fetchDocumentsPage({
        page,
        pageSize: 18,
        q: submittedQ || undefined,
        documentType: docType || undefined,
        category: category || undefined,
        language: docLang || undefined,
        institution: institution || undefined,
        volume: volume || undefined,
        yearFrom: yearFrom || undefined,
        yearTo: yearTo || undefined,
        sort,
      }),
  });

  function clearFilters() {
    setQ("");
    setSubmittedQ("");
    setDocType("");
    setCategory("");
    setDocLang("");
    setInstitution("");
    setVolume("");
    setYearFrom("");
    setYearTo("");
    setSort("newest");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Legal Library</p>
          <h1 className="text-3xl font-bold text-navy">
            {data ? `${data.total.toLocaleString()} Indexed Documents` : "Ethiopian Legal Documents"}
          </h1>
        </div>
        <Link href="/search" className="btn-primary !py-2 !px-4 !text-xs">
          Hybrid Passage Search →
        </Link>
      </div>

      {/* Filters */}
      <div className="glass rounded-3xl p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSubmittedQ(q.trim());
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-navy/40" />
            <input
              className="input-base pl-10"
              placeholder="Filter by title, proclamation number, or institution…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary !px-5">
            Apply
          </button>
          <button type="button" onClick={clearFilters} className="btn-secondary !px-4 !text-xs">
            Clear
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            className="input-base !py-2 !text-xs"
            value={docType}
            onChange={(e) => { setDocType(e.target.value); setPage(1); }}
          >
            <option value="">All types</option>
            {documentTypeOptions(meta?.document_types).map((dt) => (
              <option key={dt} value={dt}>{docTypeIcon(dt)} {docTypeLabel(dt, lang)}</option>
            ))}
          </select>

          <select
            className="input-base !py-2 !text-xs"
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
          >
            <option value="">All categories</option>
            {(meta?.categories ?? []).map((c) => (
              <option key={c.id} value={c.slug}>{lang === "am" ? c.name_am : c.name_en}</option>
            ))}
          </select>

          <select
            className="input-base !py-2 !text-xs"
            value={docLang}
            onChange={(e) => { setDocLang(e.target.value); setPage(1); }}
          >
            <option value="">All languages</option>
            <option value="en">English</option>
            <option value="am">Amharic</option>
            <option value="mul">Bilingual</option>
          </select>

          <select
            className="input-base !py-2 !text-xs"
            value={institution}
            onChange={(e) => { setInstitution(e.target.value); setPage(1); }}
          >
            <option value="">All institutions</option>
            {(meta?.institutions ?? []).map((inst) => (
              <option key={inst} value={inst}>{inst}</option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Year from"
            className="input-base !py-2 !text-xs"
            value={yearFrom}
            onChange={(e) => { setYearFrom(e.target.value); setPage(1); }}
          />

          <select
            className="input-base !py-2 !text-xs"
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
          >
            <option value="newest">Newest first</option>
            <option value="popular">Most accessed</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            list="catalog-volume-options"
            placeholder="Filter by Volume (e.g. Vol. 24, 30th Year, 25th Year No. 89)"
            className="input-base !py-2 !text-xs"
            value={volume}
            onChange={(e) => { setVolume(e.target.value); setPage(1); }}
          />
          <datalist id="catalog-volume-options">
            {(meta?.volumes ?? []).map((v) => <option key={v} value={v} />)}
          </datalist>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-clay/30 bg-clay/10 p-4 text-sm text-clay">
          {error instanceof Error ? error.message : "Failed to load documents"}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-44 shimmer rounded-3xl" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center space-y-3">
          <BookOpen className="h-10 w-10 text-navy/35 mx-auto" />
          <p className="font-semibold text-navy">No matching legal documents found</p>
          <button type="button" onClick={clearFilters} className="btn-secondary !text-xs">
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(data?.items ?? []).map((doc) => (
            <Link
              key={doc.id}
              href={`/documents/${doc.id}`}
              className="glass card-hover rounded-3xl p-5 flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <span className="badge-navy">{doc.document_type}</span>
                  {doc.publication_year && <span className="badge-gold">{doc.publication_year}</span>}
                  {doc.volume_number && <span className="badge-gold">{doc.volume_number}</span>}
                  {doc.is_demo && <span className="badge-gold">{t("sample")}</span>}
                </div>
                {doc.verification_status === "verified" && (
                  <CheckCircle2 className="h-4 w-4 text-teal shrink-0" />
                )}
              </div>

              <h2 className="line-clamp-2 text-sm font-bold text-navy leading-snug">{doc.title}</h2>

              <div className="mt-auto space-y-1 text-xs text-navy/55">
                {doc.proclamation_number && <p className="font-mono">{doc.proclamation_number}</p>}
                {doc.institution && <p className="line-clamp-1">{doc.institution}</p>}
              </div>

              <div className="flex items-center justify-between border-t border-navy/10 pt-3 text-[11px] text-navy/55">
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" /> {doc.language.toUpperCase()}
                </span>
                <span>{doc.page_count} pp.</span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn-secondary !py-2 !px-3 !text-xs"
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="text-xs font-semibold text-navy/70">
            Page {data.page} of {data.pages}
          </span>
          <button
            type="button"
            disabled={page >= data.pages}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary !py-2 !px-3 !text-xs"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
