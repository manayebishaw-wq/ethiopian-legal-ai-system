"use client";

import Link from "next/link";
import { useState } from "react";
import { Bookmark, CheckCircle2, ExternalLink, FileText, ChevronRight } from "lucide-react";
import { addBookmark, fileUrl } from "@/lib/api";
import type { SearchHit } from "@/lib/types";
import { useAuth, useI18n } from "./Providers";

const LANG_LABEL: Record<string, string> = { en: "English", am: "Amharic", mul: "Bilingual" };

function Highlight({ text, query }: { text: string; query: string }) {
  const tokens = Array.from(
    new Set((query.match(/[\w\u1200-\u137F]+/gu) ?? []).filter((w) => w.length >= 2)),
  ).slice(0, 8);
  if (!tokens.length) return <>{text}</>;
  const escaped = tokens.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  const exact = new RegExp(`^(?:${escaped.join("|")})$`, "i");
  return (
    <>
      {text.split(pattern).map((part, i) =>
        exact.test(part) ? (
          <mark
            key={i}
            className="rounded bg-gold/25 px-0.5 font-semibold text-navy not-italic"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function ResultCard({ hit, query }: { hit: SearchHit; query: string }) {
  const { t } = useI18n();
  const auth = useAuth();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const scorePercent = Math.max(5, Math.min(100, Math.round(hit.score * 100)));
  const readerHref = `/documents/${hit.document_id}?page=${hit.page_number}&q=${encodeURIComponent(query)}`;

  async function onBookmark() {
    if (!auth.email || saved || saving) return;
    setSaving(true);
    try {
      await addBookmark({ document_id: hit.document_id });
      setSaved(true);
    } catch {
      // silent fallback
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="glass card-hover rounded-3xl p-5 sm:p-6 animate-fade-up">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="badge-navy">{hit.document_type}</span>
          {hit.year && <span className="badge-navy">{hit.year}</span>}
          {hit.volume_number && <span className="badge-gold">{hit.volume_number}</span>}
          <span className="badge-teal">{LANG_LABEL[hit.language] ?? hit.language}</span>
          {hit.verification_status === "verified" ? (
            <span className="badge-green">
              <CheckCircle2 className="h-3 w-3" /> verified
            </span>
          ) : (
            <span className="badge-gold">{hit.verification_status}</span>
          )}
          {hit.is_demo && <span className="badge-gold">{t("sample")}</span>}
        </div>

        <div className="flex items-center gap-1.5 shrink-0" title={`Relevance ${scorePercent}%`}>
          <svg className="h-9 w-9 -rotate-90" viewBox="0 0 36 36">
            <circle cx="18" cy="18" r="14" fill="none" stroke="rgb(var(--navy) / 0.12)" strokeWidth="3" />
            <circle
              cx="18"
              cy="18"
              r="14"
              fill="none"
              stroke={scorePercent >= 70 ? "#0E7C7B" : scorePercent >= 40 ? "#C2933B" : "#B91C1C"}
              strokeWidth="3"
              strokeDasharray={`${scorePercent * 0.879} 87.9`}
              strokeLinecap="round"
            />
          </svg>
          <span className="text-xs font-bold text-navy/65">{scorePercent}%</span>
        </div>
      </div>

      <h2 className="text-base sm:text-lg font-bold leading-snug text-navy">{hit.title}</h2>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-navy/55">
        <span>{hit.citation}</span>
        {hit.institution && (
          <>
            <span>·</span>
            <span>{hit.institution}</span>
          </>
        )}
      </div>

      <div className="mt-3 rounded-2xl border-l-4 border-gold bg-gold/5 px-4 py-3">
        <p className="text-sm leading-7 text-navy/85 whitespace-pre-line">
          <Highlight text={hit.excerpt} query={query} />
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-navy/60">
        {(hit.article_number || hit.article_ref) && (
          <span className="badge-gold">{hit.article_number || hit.article_ref}</span>
        )}
        {hit.section_title && <span className="truncate max-w-xs">{hit.section_title}</span>}
        <span>
          {t("page")} {hit.page_number}
        </span>
        {hit.effective_date_rule && (
          <span className="text-[11px] text-teal font-medium">· {hit.effective_date_rule}</span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-navy/10 pt-3">
        <Link href={readerHref} className="btn-primary !px-3.5 !py-2 !text-xs !rounded-xl">
          <FileText className="h-3.5 w-3.5" />
          {t("open")}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
        <a
          href={fileUrl(hit.source_url)}
          target="_blank"
          rel="noreferrer"
          className="btn-secondary !px-3.5 !py-2 !text-xs !rounded-xl"
        >
          {t("original")}
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
        {auth.email && (
          <button
            type="button"
            onClick={onBookmark}
            disabled={saved || saving}
            className="btn-secondary !px-3.5 !py-2 !text-xs !rounded-xl ml-auto"
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-gold text-gold" : ""}`} />
            {saved ? t("savedBookmark") : t("saveBookmark")}
          </button>
        )}
      </div>
    </article>
  );
}
