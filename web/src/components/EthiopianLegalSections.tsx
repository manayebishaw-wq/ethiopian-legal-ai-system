"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookMarked, Gavel, ScrollText, Search } from "lucide-react";
import type { Meta } from "@/lib/types";
import { useI18n } from "./Providers";

export function EthiopianLegalSections({ meta }: { meta: Meta | null }) {
  const { lang } = useI18n();
  const [selectedVol, setSelectedVol] = useState("Vol. 24");

  const codes = meta?.legal_codes ?? [];
  const gazetaLaws = meta?.negarit_gazeta_laws ?? [];
  const cassationVols = meta?.cassation_volumes ?? [];
  const commencementClause =
    meta?.commencement_clause ||
    "The proclamation shall come into force on the date of publication in the Federal Negarit Gazeta.";

  return (
    <div className="space-y-12">
      {/* ════════════════════════════════════════════════════════════════
          THE 7 ETHIOPIAN CODES
      ════════════════════════════════════════════════════════════════ */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Codified Law</p>
            <h2 className="text-2xl font-bold text-navy">The 7 Ethiopian Legal Codes</h2>
            <p className="mt-1 text-xs sm:text-sm text-navy/65">
              Core statutory codes indexed for article lookup, cross-code comparison, and volume citation.
            </p>
          </div>
          <Link
            href="/documents?category=ethiopian-codes"
            className="text-sm font-semibold text-teal hover:underline inline-flex items-center gap-1"
          >
            Browse indexed codes <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {codes.map((code) => (
            <Link
              key={code.id}
              href={`/search?q=${encodeURIComponent(code.proclamation_number || code.title_en)}`}
              className="glass card-hover rounded-3xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="badge-navy font-mono">{code.proclamation_number}</span>
                  <span className={code.indexed ? "badge-teal" : "badge-gold"}>
                    {code.indexed ? "Indexed" : "Catalogue Ref"}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-navy leading-snug">
                  {lang === "am" ? code.title_am : code.title_en}
                </h3>
                <p className="text-[11px] font-medium text-teal">
                  {lang === "am" ? code.title_en : code.title_am}
                </p>
                <p className="text-xs text-navy/60 line-clamp-2">{code.summary}</p>
              </div>
              <div className="flex items-center justify-between border-t border-navy/10 pt-2.5 text-[11px] text-navy/60">
                <span className="inline-flex items-center gap-1 truncate">
                  <BookMarked className="h-3.5 w-3.5 text-gold shrink-0" />
                  {code.volume_number}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-navy/40 shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          FEDERAL NEGARIT GAZETA — LAWS & PROCLAMATIONS
      ════════════════════════════════════════════════════════════════ */}
      <section className="glass rounded-4xl p-6 sm:p-8 space-y-5 border border-gold/25">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
              Official Statutory Gazette
            </p>
            <h2 className="text-2xl font-bold text-navy">
              Federal Negarit Gazeta — Laws &amp; Proclamations
            </h2>
            <p className="text-xs sm:text-sm font-medium text-teal inline-flex items-center gap-2">
              <ScrollText className="h-4 w-4 shrink-0" />
              {commencementClause}
            </p>
          </div>
          <Link
            href="/documents?document_type=proclamation"
            className="btn-secondary !py-2 !px-3.5 !text-xs"
          >
            All Proclamations <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {gazetaLaws.map((law) => (
            <Link
              key={law.id}
              href={`/search?q=${encodeURIComponent(law.proclamation_number || law.title_en)}`}
              className="rounded-2xl border border-navy/10 bg-surface p-4 card-hover flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="badge-gold font-mono">{law.proclamation_number}</span>
                  <span className="text-[10px] font-semibold text-navy/55">{law.volume_number}</span>
                </div>
                <h3 className="text-xs font-bold text-navy leading-snug">
                  {lang === "am" ? law.title_am : law.title_en}
                </h3>
                <p className="text-[11px] text-navy/60 line-clamp-2">{law.summary}</p>
              </div>
              <span className="text-[11px] font-semibold text-teal inline-flex items-center gap-1">
                {law.indexed ? "Search indexed text →" : "Suggest & locate →"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          CASSATION DECISIONS & VOLUME SEARCH
      ════════════════════════════════════════════════════════════════ */}
      <section className="rounded-3xl bg-navy-gradient p-6 sm:p-8 text-white shadow-card-lg space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">
              Federal Supreme Court &amp; Volume Search
            </p>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Gavel className="h-6 w-6 text-gold" />
              Cassation Decisions &amp; Case Retrieval
            </h2>
            <p className="text-xs sm:text-sm text-white/75">
              Retrieve Federal Supreme Court Cassation Division precedents by file number, statutory article, or official volume (Vol. 1 – Vol. 26).
            </p>
          </div>
          <Link href="/cases" className="btn-gold !py-2 !px-4 !text-xs">
            Open Case Retrieval <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
          <label className="text-xs font-bold uppercase tracking-wider text-gold shrink-0" htmlFor="cassation-vol-select">
            Volume Search:
          </label>
          <select
            id="cassation-vol-select"
            value={selectedVol}
            onChange={(e) => setSelectedVol(e.target.value)}
            className="rounded-xl border border-white/25 bg-navy-deep px-3 py-2 text-xs font-semibold text-white"
          >
            {(cassationVols.length > 0
              ? cassationVols.map((v) => v.volume_number)
              : Array.from({ length: 26 }, (_, i) => `Vol. ${i + 1}`)
            ).map((vol) => (
              <option key={vol} value={vol}>
                Cassation {vol}
              </option>
            ))}
          </select>

          <Link
            href={`/search?q=${encodeURIComponent(selectedVol)}&volume=${encodeURIComponent(selectedVol)}`}
            className="btn-gold !py-2 !px-4 !text-xs"
          >
            <Search className="h-3.5 w-3.5" /> Search Legal Corpus ({selectedVol})
          </Link>

          <Link
            href={`/cases?volume=${encodeURIComponent(selectedVol)}`}
            className="rounded-xl border border-white/30 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10"
          >
            Filter Cassation Cases ({selectedVol})
          </Link>
        </div>
      </section>
    </div>
  );
}
