"use client";

import { useState } from "react";
import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { Filters as FilterState, Meta } from "@/lib/types";
import { emptyFilters } from "@/lib/types";
import { documentTypeOptions, docTypeLabel } from "@/lib/documentTypes";
import { useI18n } from "./Providers";

type Props = {
  filters: FilterState;
  meta: Meta | null;
  onChange: (next: FilterState) => void;
};

export function Filters({ filters, meta, onChange }: Props) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);

  const activeCount = [
    filters.document_type,
    filters.category,
    filters.language,
    filters.institution,
    filters.volume,
    filters.year_from,
    filters.year_to,
    filters.verification_status,
    filters.source_kind,
  ].filter(Boolean).length;

  function set<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="glass rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-navy"
        >
          <SlidersHorizontal className="h-4 w-4 text-gold" />
          <span>{t("filters")}</span>
          {activeCount > 0 && (
            <span className="badge-gold">{activeCount}</span>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Sort results"
            value={filters.sort}
            onChange={(e) => set("sort", e.target.value as FilterState["sort"])}
            className="rounded-xl border border-navy/15 bg-surface px-3 py-1.5 text-xs font-medium text-navy"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="newest">Sort: Newest year</option>
            <option value="oldest">Sort: Oldest year</option>
          </select>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={() => onChange(emptyFilters)}
              className="inline-flex items-center gap-1 rounded-xl border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy/70 hover:text-navy"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="mt-4 grid gap-3 border-t border-navy/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              {t("type")}
            </label>
            <select
              className="input-base !py-2 !text-xs"
              value={filters.document_type}
              onChange={(e) => set("document_type", e.target.value)}
            >
              <option value="">{t("any")}</option>
              {documentTypeOptions(meta?.document_types).map((dt) => (
                <option key={dt} value={dt}>
                  {docTypeLabel(dt, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              {t("category")}
            </label>
            <select
              className="input-base !py-2 !text-xs"
              value={filters.category}
              onChange={(e) => set("category", e.target.value)}
            >
              <option value="">{t("any")}</option>
              {(meta?.categories ?? []).map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {lang === "am" ? cat.name_am : cat.name_en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              {t("institution")}
            </label>
            <select
              className="input-base !py-2 !text-xs"
              value={filters.institution}
              onChange={(e) => set("institution", e.target.value)}
            >
              <option value="">{t("any")}</option>
              {(meta?.institutions ?? []).map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              {t("language")}
            </label>
            <select
              className="input-base !py-2 !text-xs"
              value={filters.language}
              onChange={(e) => set("language", e.target.value)}
            >
              <option value="">{t("any")}</option>
              <option value="en">English (en)</option>
              <option value="am">Amharic (am)</option>
              <option value="mul">Bilingual (mul)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              {t("yearFrom")}
            </label>
            <input
              type="number"
              min={1940}
              max={2100}
              placeholder="e.g. 2000"
              className="input-base !py-2 !text-xs"
              value={filters.year_from}
              onChange={(e) => set("year_from", e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              {t("yearTo")}
            </label>
            <input
              type="number"
              min={1940}
              max={2100}
              placeholder="e.g. 2026"
              className="input-base !py-2 !text-xs"
              value={filters.year_to}
              onChange={(e) => set("year_to", e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              {t("verification")}
            </label>
            <select
              className="input-base !py-2 !text-xs"
              value={filters.verification_status}
              onChange={(e) => set("verification_status", e.target.value)}
            >
              <option value="">{t("any")}</option>
              <option value="verified">Verified</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              Source Kind
            </label>
            <select
              className="input-base !py-2 !text-xs"
              value={filters.source_kind}
              onChange={(e) => set("source_kind", e.target.value)}
            >
              <option value="">All sources</option>
              <option value="legislation">Legislation Only</option>
              <option value="court_decision">Court Decisions Only</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-navy/55">
              Volume Search / Filter
            </label>
            <input
              type="text"
              list="legal-volume-options"
              placeholder="e.g. Vol. 24, 25th Year"
              className="input-base !py-2 !text-xs"
              value={filters.volume}
              onChange={(e) => set("volume", e.target.value)}
            />
            <datalist id="legal-volume-options">
              {Array.from(
                new Set([
                  ...(meta?.volumes ?? []),
                  "Vol. 24",
                  "Vol. 25",
                  "Vol. 26",
                  "30th Year",
                  "26th Year No. 26",
                  "25th Year No. 89",
                ]),
              ).map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </div>
        </div>
      )}
    </div>
  );
}
