"use client";

import { useEffect, useState } from "react";
import { Mic, Search, Square } from "lucide-react";
import { fetchSuggestions } from "@/lib/api";
import type { SearchSuggestion } from "@/lib/types";
import { useI18n } from "./Providers";

type Props = {
  query: string;
  recording?: boolean;
  onQuery: (value: string) => void;
  onSubmit: (override?: string) => void;
  onMic?: () => void;
  darkSurface?: boolean;
};

export function SearchBar({
  query,
  recording = false,
  onQuery,
  onSubmit,
  onMic,
  darkSurface = false,
}: Props) {
  const { t } = useI18n();
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      fetchSuggestions(trimmed)
        .then((res) => setSuggestions(res))
        .catch(() => setSuggestions([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOpen(false);
          onSubmit();
        }}
        className="relative flex items-center"
      >
        <div className="pointer-events-none absolute left-4 flex items-center text-navy/45">
          <Search className="h-5 w-5" />
        </div>

        <label className="sr-only" htmlFor="legal-query">
          {t("placeholder")}
        </label>
        <input
          id="legal-query"
          type="search"
          autoComplete="off"
          className={`h-14 w-full rounded-2xl border pl-12 pr-40 text-sm sm:text-base shadow-card-lg transition-all duration-200 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30 ${
            darkSurface
              ? "border-white/25 bg-white text-navy-deep placeholder:text-navy-deep/45"
              : "border-navy/15 bg-surface text-navy placeholder:text-navy/40"
          }`}
          placeholder={t("placeholder")}
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => {
            onQuery(e.target.value);
            setOpen(true);
          }}
        />

        <div className="absolute right-2 flex items-center gap-1.5">
          {onMic && (
            <button
              type="button"
              onClick={onMic}
              aria-pressed={recording}
              aria-label={recording ? t("stop") : t("voice")}
              title={recording ? t("stop") : t("voice")}
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-all ${
                recording
                  ? "bg-clay/15 text-clay"
                  : "text-navy-deep/55 hover:bg-navy/10 hover:text-navy-deep"
              }`}
            >
              {recording && <span className="animate-pulse-ring absolute inset-0 rounded-xl bg-clay/25" />}
              {recording ? <Square className="h-4 w-4 relative z-10 fill-current" /> : <Mic className="h-5 w-5" />}
            </button>
          )}

          <button type="submit" className="btn-gold h-10 !px-4 !text-sm !rounded-xl">
            {t("search")}
          </button>
        </div>
      </form>

      {open && suggestions.length > 0 && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-navy/15 bg-surface shadow-card-lg divide-y divide-navy/5">
          {suggestions.map((s, idx) => (
            <li key={`${s.text}-${idx}`}>
              <button
                type="button"
                onMouseDown={() => {
                  const chosen = s.proclamation_number || s.text;
                  onQuery(chosen);
                  setOpen(false);
                  onSubmit(chosen);
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm text-navy hover:bg-navy/5"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{s.text}</p>
                  {(s.volume_number || s.note) && (
                    <p className="truncate text-[11px] text-navy/55">
                      {s.volume_number ? `${s.volume_number} · ` : ""}
                      {s.note || ""}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {s.indexed === false ? (
                    <span className="badge-gold">Catalogue</span>
                  ) : (
                    <span className="badge-teal">Indexed</span>
                  )}
                  <span className="badge-navy">{s.kind}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
