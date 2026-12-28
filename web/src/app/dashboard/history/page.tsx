"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { History, RotateCcw, Trash2 } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { clearAllHistory, deleteHistoryItem, fetchSearchHistory } from "@/lib/api";

export default function DashboardHistoryPage() {
  const qc = useQueryClient();
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["search-history"],
    queryFn: fetchSearchHistory,
  });

  async function onDelete(id: string) {
    await deleteHistoryItem(id);
    await qc.invalidateQueries({ queryKey: ["search-history"] });
    await qc.invalidateQueries({ queryKey: ["user-dashboard"] });
  }

  async function onClearAll() {
    await clearAllHistory();
    await qc.invalidateQueries({ queryKey: ["search-history"] });
    await qc.invalidateQueries({ queryKey: ["user-dashboard"] });
  }

  return (
    <DashboardShell>
      <div className="glass rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-gold" />
            <h1 className="text-xl font-bold text-navy">Search History</h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={() => void onClearAll()}
              className="btn-secondary !py-1.5 !px-3 !text-xs text-clay border-clay/30"
            >
              Clear All History
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="h-36 shimmer rounded-2xl" />
        ) : items.length === 0 ? (
          <p className="text-sm text-navy/60">Your search history is empty.</p>
        ) : (
          <ul className="space-y-2.5">
            {items.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy/10 bg-paper p-4">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-navy">{h.query}</p>
                  <p className="text-xs text-navy/55 mt-0.5">
                    {h.search_type.toUpperCase()} · {h.detected_language.toUpperCase()} · {h.results_count} results
                    {h.took_ms != null ? ` · ${h.took_ms}ms` : ""} · {new Date(h.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={`/search?q=${encodeURIComponent(h.query)}`}
                    className="btn-primary !py-1.5 !px-3 !text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Repeat
                  </Link>
                  <button
                    type="button"
                    onClick={() => void onDelete(h.id)}
                    className="btn-secondary !py-1.5 !px-2.5 !text-xs"
                    aria-label="Delete item"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-clay" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardShell>
  );
}
