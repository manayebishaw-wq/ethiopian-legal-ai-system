"use client";

import Link from "next/link";
import { ArrowUpRight, Lock, Sparkles } from "lucide-react";
import { ApiError } from "@/lib/api";

export function UpgradePromptCard({ error }: { error: unknown }) {
  if (!(error instanceof ApiError) || error.status !== 402) {
    return null;
  }

  const requiredPlan = (error.required_plan || "premium").replace(/_/g, " ");
  const currentPlan = (error.current_plan || "free").replace(/_/g, " ");

  return (
    <div className="glass rounded-3xl border border-gold/45 bg-gradient-to-br from-gold/10 via-surface to-teal/5 p-5 sm:p-6 space-y-3 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-gold/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gold">
          {error.quota_exceeded ? <Sparkles className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          <span>{error.quota_exceeded ? "Monthly Limit Reached" : "Plan Upgrade Required"}</span>
        </div>
        <span className="badge-navy uppercase">Current: {currentPlan}</span>
      </div>

      <p className="text-sm font-medium text-navy leading-relaxed">{error.message}</p>

      {error.used != null && error.limit != null && (
        <p className="text-xs font-mono text-navy/65">
          Usage: {error.used} / {error.limit} used this month
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Link
          href={`/pricing?highlight=${encodeURIComponent(error.required_plan || "premium")}`}
          className="btn-gold !py-2 !px-4 !text-xs"
        >
          Upgrade to {requiredPlan} <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        <Link href="/dashboard/billing" className="btn-secondary !py-2 !px-4 !text-xs">
          Manage Subscription
        </Link>
      </div>
    </div>
  );
}
