"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Bot, Building2, FileText, Mic, Quote, Sparkles, TriangleAlert } from "lucide-react";
import { ResultCard } from "@/components/ResultCard";
import { VoiceRecorderPanel } from "@/components/VoiceRecorderPanel";
import { useI18n } from "@/components/Providers";
import { askAssistant, searchDocuments } from "@/lib/api";
import { emptyFilters, type AssistantAskResponse, type SearchHit } from "@/lib/types";

const EXAMPLES: { en: string; am: string; om: string; ti: string }[] = [
  {
    en: "What does the constitution say about freedom of expression?",
    am: "ሕገ መንግሥቱ ስለ አስተሳሰብ ነፃነት ምን ይላል?",
    om: "Heerri waa'ee bilisummaa yaadaa maal jedha?",
    ti: "ሕገ መንግስቲ ብዛዕባ ናጽነት ሓሳብ እንታይ ይብል?",
  },
  {
    en: "Find court cases about employment termination",
    am: "ስለ የሥራ መቋረጥ የፍርድ ቤት ጉዳዮችን ፈልግ",
    om: "Dhimma murtii waa'ee adda ba'iinsa hojii barbaadi",
    ti: "ብዛዕባ ምቑራጽ ስራሕ ጉዳያት ፍርዲ ድለ",
  },
  {
    en: "What is the notice period for ending a lease?",
    am: "የኪራይ ውል ለመቋረጥ የማሳወቂያ ጊዜ ስንት ነው?",
    om: "Yeroon beeksisa waliigaltee kireeffannaa addaan citiif meeqa?",
    ti: "ውልና ክቕረጽ ንምሕባር ግዜ ክንደይ እዩ?",
  },
];

export default function VoicePage() {
  const { lang, t } = useI18n();
  const [transcript, setTranscript] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [answer, setAnswer] = useState<AssistantAskResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [asked, setAsked] = useState(false);

  async function handleTranscript(text: string) {
    const clean = text.trim();
    if (clean.length < 2) return;
    setTranscript(clean);
    setLoading(true);
    setError("");
    setAnswer(null);
    setResults([]);
    setAsked(true);
    try {
      const [search, reply] = await Promise.allSettled([
        searchDocuments(clean, emptyFilters, 1, 8),
        askAssistant({ question: clean, language: lang }),
      ]);

      if (search.status === "fulfilled") {
        setResults(search.value.results);
      }
      if (reply.status === "fulfilled") {
        setAnswer(reply.value);
      }
      if (search.status === "rejected" && reply.status === "rejected") {
        throw new Error("The legal repository is not reachable right now.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Voice search failed. You can still search by typing.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pb-10">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-navy/12 bg-surface text-navy/70 transition-colors hover:border-gold/50 hover:text-gold"
          aria-label={t("backToSearch")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">{t("voiceAssistant")}</p>
          <h1 className="truncate text-xl font-bold text-navy sm:text-2xl">{t("speakQuestion")}</h1>
        </div>
        <span className="ml-auto hidden items-center gap-1 rounded-full border border-teal/25 bg-teal/10 px-2.5 py-1 text-[11px] font-semibold text-teal sm:inline-flex">
          <Mic className="h-3 w-3" /> EN · አማ
        </span>
      </div>

      {/* Recorder card */}
      <section className="glass relative overflow-hidden rounded-3xl p-5 sm:p-7">
        <div
          className="pointer-events-none absolute inset-x-0 -top-24 h-48 opacity-70"
          style={{
            background: "radial-gradient(60% 100% at 50% 100%, rgba(223,184,100,0.22), transparent 70%)",
          }}
        />
        <p className="relative mx-auto mb-4 max-w-md text-center text-xs leading-relaxed text-navy/60">
          {t("voiceIntro")}
        </p>
        <div className="relative">
          <VoiceRecorderPanel onSearchTranscript={handleTranscript} />
        </div>
      </section>

      {/* Examples */}
      {!asked && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            <p className="text-[11px] font-bold uppercase tracking-wide text-navy/50">{t("brief")}</p>
          </div>
          <div className="grid gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example.en}
                type="button"
                onClick={() => void handleTranscript(example[lang])}
                className="flex items-center gap-3 rounded-2xl border border-navy/10 bg-surface px-4 py-3 text-left text-sm text-navy/75 transition-colors hover:border-gold/50 hover:text-navy"
              >
                <Quote className="h-4 w-4 shrink-0 text-teal" />
                <span className="min-w-0 flex-1">{example[lang]}</span>
                <span className="shrink-0 text-[11px] font-semibold text-gold">→</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {loading && (
        <div className="space-y-3">
          <div className="h-28 shimmer rounded-3xl" />
          <div className="h-20 shimmer rounded-2xl" />
          <div className="h-20 shimmer rounded-2xl" />
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-clay/30 bg-clay/10 p-4 text-sm text-clay">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p>{error}</p>
            <Link href="/search" className="mt-1 inline-block font-semibold underline">
              {t("search")} →
            </Link>
          </div>
        </div>
      )}

      {/* Grounded answer */}
      {answer && !loading && (
        <section className="space-y-3 rounded-3xl border border-gold/25 bg-surface p-5 sm:p-6 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-gold">
              <Bot className="h-4 w-4" /> {t("aiAnswer")}
            </span>
            <span className="rounded-full bg-navy/8 px-2 py-0.5 text-[10px] font-semibold text-navy/55">
              {answer.used_model}
            </span>
          </div>

          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-navy/85">{answer.answer}</p>

          {answer.insufficient_evidence && (
            <p className="rounded-xl border border-clay/25 bg-clay/8 px-3 py-2 text-xs text-clay">
              {t("low")}
            </p>
          )}

          {answer.citations.length > 0 && (
            <div className="space-y-2 border-t border-navy/10 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-navy/45">{t("citations")}</p>
              <div className="grid gap-2">
                {answer.citations.slice(0, 4).map((citation) => (
                  <Link
                    key={`${citation.document_id}-${citation.article_number ?? citation.page_number}-${citation.title}`}
                    href={`/documents/${citation.document_id}`}
                    className="flex items-start gap-2.5 rounded-xl border border-navy/10 bg-paper/70 px-3 py-2 transition-colors hover:border-teal/40"
                  >
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold text-navy">{citation.title}</span>
                      <span className="block text-[11px] text-navy/50">
                        {citation.article_number ? `${t("article")} ${citation.article_number} · ` : ""}
                        {t("page")} {citation.page_number} · {citation.document_type}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {answer.related_documents.length > 0 && (
            <div className="space-y-2 border-t border-navy/10 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-navy/45">{t("recent")}</p>
              {answer.related_documents.slice(0, 3).map((doc) => (
                <Link
                  key={doc.id}
                  href={`/documents/${doc.id}`}
                  className="flex items-center gap-2 text-xs text-navy/70 hover:text-teal"
                >
                  <Building2 className="h-3.5 w-3.5 text-navy/35" />
                  <span className="truncate">{doc.title}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Passage hits */}
      {!loading && transcript && results.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-navy">
            {t("voiceResultsFor")} &ldquo;{transcript}&rdquo;
            <span className="ml-2 rounded-full bg-navy/8 px-2 py-0.5 text-[11px] font-semibold text-navy/55">
              {results.length}
            </span>
          </h2>
          <div className="space-y-3">
            {results.map((hit) => (
              <ResultCard key={hit.chunk_id} hit={hit} query={transcript} />
            ))}
          </div>
        </section>
      )}

      {!loading && transcript && results.length === 0 && !answer && !error && (
        <p className="rounded-2xl border border-navy/10 bg-surface p-4 text-center text-sm text-navy/60">
          {t("noVoiceResults")}
        </p>
      )}
    </div>
  );
}
