"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  ApiError,
  askAssistant,
  deleteConversation,
  fetchConversation,
  fetchConversations,
} from "@/lib/api";
import type { AssistantAskResponse, Citation } from "@/lib/types";
import { useAuth, useI18n } from "./Providers";
import { UpgradePromptCard } from "./UpgradePromptCard";

type DisplayTurn = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  verified_facts?: string[];
  interpretation_notes?: string[];
  missing_evidence?: string | null;
  insufficient_evidence?: boolean;
  used_model?: string | null;
  disclaimer?: string;
};

export function AssistantExperience({ initialQuestion = "" }: { initialQuestion?: string }) {
  const { lang, t } = useI18n();
  const auth = useAuth();
  const [question, setQuestion] = useState(initialQuestion);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<DisplayTurn[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const {
    data: conversations = [],
    refetch: refetchConvs,
  } = useQuery({
    queryKey: ["assistant-conversations"],
    queryFn: fetchConversations,
    enabled: Boolean(auth.email),
  });

  useEffect(() => {
    if (initialQuestion.trim().length >= 2 && turns.length === 0) {
      void submitQuestion(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadConversation(id: string) {
    setError(null);
    try {
      const detail = await fetchConversation(id);
      setConversationId(detail.id);
      setTurns(
        detail.messages.map((m) => ({
          id: m.id,
          role: m.role === "assistant" ? "assistant" : "user",
          content: m.content,
          citations: m.citations_json,
          insufficient_evidence: m.insufficient_evidence,
          used_model: m.used_model,
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load conversation");
    }
  }

  async function onDeleteConv(id: string) {
    try {
      await deleteConversation(id);
      if (conversationId === id) {
        setConversationId(null);
        setTurns([]);
      }
      await refetchConvs();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete conversation");
    }
  }

  async function submitQuestion(text: string) {
    const clean = text.trim();
    if (clean.length < 2 || loading) return;
    setError(null);
    const userTurn: DisplayTurn = {
      id: `user-${Date.now()}`,
      role: "user",
      content: clean,
    };
    setTurns((prev) => [...prev, userTurn]);
    setQuestion("");
    setLoading(true);
    try {
      const res: AssistantAskResponse = await askAssistant({
        question: clean,
        conversation_id: conversationId,
        language: lang,
      });
      if (res.conversation_id) setConversationId(res.conversation_id);
      setTurns((prev) => [
        ...prev,
        {
          id: `ast-${Date.now()}`,
          role: "assistant",
          content: res.answer,
          citations: res.citations,
          verified_facts: res.verified_facts,
          interpretation_notes: res.interpretation_notes,
          missing_evidence: res.missing_evidence,
          insufficient_evidence: res.insufficient_evidence,
          used_model: res.used_model,
          disclaimer: res.disclaimer,
        },
      ]);
      if (auth.email) void refetchConvs();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void submitQuestion(question);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[270px_1fr]">
      {/* History Sidebar */}
      <aside className="glass h-fit rounded-3xl p-4 space-y-3">
        <button
          type="button"
          onClick={() => {
            setConversationId(null);
            setTurns([]);
          }}
          className="btn-primary w-full !py-2.5 !text-xs"
        >
          <MessageSquarePlus className="h-4 w-4" /> New Research Session
        </button>

        {!auth.email ? (
          <p className="text-xs text-navy/60 leading-relaxed px-1">
            Sign in to save conversation history and ask follow-up questions across sessions.
          </p>
        ) : conversations.length === 0 ? (
          <p className="text-xs text-navy/50 px-1">No saved conversations yet.</p>
        ) : (
          <ul className="space-y-1 max-h-[420px] overflow-y-auto">
            {conversations.map((c) => (
              <li
                key={c.id}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                  conversationId === c.id ? "bg-navy-solid text-white" : "hover:bg-navy/5 text-navy"
                }`}
              >
                <button
                  type="button"
                  onClick={() => void loadConversation(c.id)}
                  className="truncate text-left flex-1 font-medium"
                >
                  {c.title}
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteConv(c.id)}
                  aria-label="Delete conversation"
                  className="opacity-60 hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>

      {/* Main RAG Workspace */}
      <div className="glass flex flex-col rounded-3xl p-5 sm:p-6 min-h-[580px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy/10 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-solid text-gold">
              <Bot className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-navy">Grounded Ethiopian Legal Assistant (RAG)</h1>
              <p className="text-xs text-navy/60">
                Answers cite indexed proclamations, regulations, and court records only — never fabricated provisions.
              </p>
            </div>
          </div>
          <span className="badge-teal">EN / አማርኛ</span>
        </div>

        {/* Legal Notice */}
        <div className="flex items-start gap-2 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-2.5 text-xs text-navy/85">
          <ShieldAlert className="h-4 w-4 text-gold shrink-0 mt-0.5" />
          <p>{t("disclaimer")}</p>
        </div>

        {/* Conversation Feed */}
        <div className="flex-1 space-y-4 overflow-y-auto pr-1">
          {turns.length === 0 && (
            <div className="rounded-2xl border border-dashed border-navy/15 p-6 text-center space-y-4">
              <p className="text-sm font-semibold text-navy">Ask a question in English or Amharic</p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  "How does the Federal Negarit Gazeta catalogue proclamations?",
                  "What must a reader verify before citing a court judgment?",
                  "አዋጅ በፌዴራል ነጋሪት ጋዜጣ እንዴት ይመዘገባል?",
                ].map((sampleQ) => (
                  <button
                    key={sampleQ}
                    type="button"
                    onClick={() => void submitQuestion(sampleQ)}
                    className="rounded-xl border border-navy/15 bg-surface px-3 py-2 text-xs font-medium text-navy hover:border-gold"
                  >
                    {sampleQ}
                  </button>
                ))}
              </div>
            </div>
          )}

          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`rounded-2xl p-4 sm:p-5 space-y-3 ${
                turn.role === "user"
                  ? "ml-auto max-w-2xl bg-navy-solid text-white"
                  : "border border-navy/10 bg-surface text-navy"
              }`}
            >
              <div className="flex items-center justify-between text-[11px] opacity-70">
                <span className="font-bold uppercase tracking-wide">
                  {turn.role === "user" ? "Your Question" : `Legal Assistant (${turn.used_model || "RAG"})`}
                </span>
                {turn.insufficient_evidence && (
                  <span className="badge-gold">
                    <AlertTriangle className="h-3 w-3" /> Insufficient Evidence
                  </span>
                )}
              </div>

              <div className="whitespace-pre-wrap text-sm leading-7">{turn.content}</div>

              {turn.missing_evidence && (
                <div className="rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-xs text-navy/85">
                  <strong>Evidence Gap:</strong> {turn.missing_evidence}
                </div>
              )}

              {turn.citations && turn.citations.length > 0 && (
                <div className="border-t border-navy/10 pt-3 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-gold">
                    Verified Source Citations ({turn.citations.length})
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {turn.citations.map((cit, idx) => (
                      <div
                        key={`${cit.document_id}-${cit.page_number}-${idx}`}
                        className="rounded-xl border border-navy/10 bg-paper p-3 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-navy line-clamp-1">
                            [{idx + 1}] {cit.title}
                          </span>
                          {cit.verification_status === "verified" && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-teal shrink-0" />
                          )}
                        </div>
                        <p className="text-navy/60">
                          {cit.proclamation_number ? `${cit.proclamation_number} · ` : ""}
                          {cit.article_number ? `${cit.article_number} · ` : ""}
                          Page {cit.page_number}
                        </p>
                        <div className="flex gap-2 pt-1">
                          <Link
                            href={`/documents/${cit.document_id}?page=${cit.page_number}`}
                            className="inline-flex items-center gap-1 font-semibold text-teal hover:underline"
                          >
                            <FileText className="h-3 w-3" /> Open page {cit.page_number}
                          </Link>
                          <a
                            href={cit.source_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-navy/60 hover:text-navy"
                          >
                            PDF <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-sm text-navy/65">
              Retrieving legal provisions and validating citations…
            </div>
          )}
        </div>

        {error instanceof ApiError && error.status === 402 ? (
          <UpgradePromptCard error={error} />
        ) : error ? (
          <div className="rounded-xl border border-clay/30 bg-clay/10 px-4 py-2.5 text-xs text-clay">
            {error instanceof Error ? error.message : String(error)}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex gap-2 border-t border-navy/10 pt-3">
          <input
            type="text"
            className="input-base"
            placeholder="Ask a legal research question in English or አማርኛ…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button type="submit" disabled={loading || question.trim().length < 2} className="btn-primary shrink-0">
            <Send className="h-4 w-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
