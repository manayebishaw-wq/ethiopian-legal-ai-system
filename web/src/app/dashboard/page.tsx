"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, Bot, Building2, CreditCard, FileText, History, Search } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { fetchMySubscription, fetchUserDashboard } from "@/lib/api";

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["user-dashboard"],
    queryFn: fetchUserDashboard,
  });
  const { data: sub } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: fetchMySubscription,
  });

  return (
    <DashboardShell>
      {isLoading ? (
        <div className="h-64 shimmer rounded-3xl" />
      ) : error ? (
        <div className="rounded-2xl border border-clay/30 bg-clay/10 p-4 text-sm text-clay">
          {error instanceof Error ? error.message : "Failed to load dashboard"}
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <div className="rounded-3xl bg-navy-gradient p-6 sm:p-8 text-white shadow-card-lg flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Personal Legal Workspace</p>
              <h1 className="mt-1 text-2xl font-bold">
                Welcome back, {data.user.full_name || data.user.email}
              </h1>
              <p className="mt-1 text-xs text-white/70">
                Role: {data.user.role} · Preferred language: {data.user.preferred_language.toUpperCase()}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/dashboard/search" className="btn-gold !py-2 !px-4 !text-xs">
                <Search className="h-3.5 w-3.5" /> New Search
              </Link>
              <Link href="/dashboard/assistant" className="btn-teal !py-2 !px-4 !text-xs">
                <Bot className="h-3.5 w-3.5" /> AI Assistant
              </Link>
              <Link href="/dashboard/billing" className="btn-secondary !bg-white/10 !text-white !border-white/25 !py-2 !px-4 !text-xs">
                <CreditCard className="h-3.5 w-3.5 text-gold" /> {sub ? `${sub.plan.name_en} Plan` : "Subscription"}
              </Link>
              <Link href="/dashboard/workspace" className="btn-secondary !bg-white/10 !text-white !border-white/25 !py-2 !px-4 !text-xs">
                <Building2 className="h-3.5 w-3.5 text-teal" /> Team Workspace
              </Link>
            </div>
          </div>

          {/* KPI Stats */}
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Saved Bookmarks", value: data.bookmarks_count, icon: Bookmark, href: "/dashboard/bookmarks" },
              { label: "Recorded Searches", value: data.searches_count, icon: History, href: "/dashboard/history" },
              { label: "AI Research Sessions", value: data.conversations_count, icon: Bot, href: "/dashboard/assistant" },
            ].map(({ label, value, icon: Icon, href }) => (
              <Link key={label} href={href} className="glass card-hover rounded-3xl p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy/55">{label}</p>
                  <p className="mt-1 text-3xl font-bold text-navy">{value}</p>
                </div>
                <Icon className="h-7 w-7 text-gold" />
              </Link>
            ))}
          </div>

          {/* Recent Searches & Saved Docs */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-navy">Recent Searches</h2>
                <Link href="/dashboard/history" className="text-xs font-semibold text-teal hover:underline">
                  Manage →
                </Link>
              </div>
              {data.recent_searches.length === 0 ? (
                <p className="text-xs text-navy/55">No recent searches yet.</p>
              ) : (
                <ul className="space-y-2">
                  {data.recent_searches.map((h) => (
                    <li key={h.id} className="flex items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2 text-xs">
                      <Link href={`/search?q=${encodeURIComponent(h.query)}`} className="font-semibold text-navy hover:text-gold truncate">
                        {h.query}
                      </Link>
                      <span className="text-navy/50 shrink-0">{h.results_count} hits</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="glass rounded-3xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-navy">Saved Legal Documents</h2>
                <Link href="/dashboard/bookmarks" className="text-xs font-semibold text-teal hover:underline">
                  All bookmarks →
                </Link>
              </div>
              {data.saved_documents.length === 0 ? (
                <p className="text-xs text-navy/55">No bookmarked documents yet.</p>
              ) : (
                <ul className="space-y-2">
                  {data.saved_documents.map((b) => (
                    <li key={b.id} className="rounded-xl bg-paper px-3 py-2 text-xs">
                      {b.document ? (
                        <Link href={`/documents/${b.document.id}`} className="flex items-center justify-between font-semibold text-navy hover:text-gold">
                          <span className="truncate">{b.document.title}</span>
                          <FileText className="h-3.5 w-3.5 text-teal shrink-0" />
                        </Link>
                      ) : b.court_case ? (
                        <Link href="/cases" className="font-semibold text-navy">
                          {b.court_case.case_number} — {b.court_case.case_title}
                        </Link>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Recently Pushed / Published Legal Documents */}
          <div className="glass rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-navy">Recently Pushed &amp; Published Legal Documents</h2>
              <Link href="/documents" className="text-xs font-semibold text-teal hover:underline">
                Browse all →
              </Link>
            </div>
            {data.recent_documents.length === 0 ? (
              <p className="text-xs text-navy/55">No published legal documents yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.recent_documents.map((doc) => (
                  <Link
                    key={doc.id}
                    href={`/documents/${doc.id}`}
                    className="rounded-2xl border border-navy/10 bg-paper p-3.5 hover:border-gold/50 transition space-y-1.5"
                  >
                    <div className="flex flex-wrap gap-1.5">
                      <span className="badge-navy">{doc.document_type}</span>
                      {doc.volume_number && <span className="badge-gold">{doc.volume_number}</span>}
                      <span className="badge-teal">{doc.language.toUpperCase()}</span>
                    </div>
                    <p className="text-xs font-bold text-navy line-clamp-2">{doc.title}</p>
                    <p className="text-[11px] text-navy/55 truncate">
                      {doc.proclamation_number || doc.institution || doc.source_filename}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </DashboardShell>
  );
}
