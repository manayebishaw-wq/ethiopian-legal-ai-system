"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Trash2 } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { fetchBookmarks, removeBookmark } from "@/lib/api";

export default function DashboardBookmarksPage() {
  const qc = useQueryClient();
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["bookmarks"],
    queryFn: fetchBookmarks,
  });

  async function onRemove(id: string) {
    await removeBookmark(id);
    await qc.invalidateQueries({ queryKey: ["bookmarks"] });
    await qc.invalidateQueries({ queryKey: ["user-dashboard"] });
  }

  return (
    <DashboardShell>
      <div className="glass rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <Bookmark className="h-5 w-5 text-gold" />
          <h1 className="text-xl font-bold text-navy">Saved Bookmarks</h1>
        </div>

        {isLoading ? (
          <div className="h-36 shimmer rounded-2xl" />
        ) : items.length === 0 ? (
          <p className="text-sm text-navy/60">No bookmarks saved yet. Open any search result or document to save it.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-4 rounded-2xl border border-navy/10 bg-paper p-4">
                <div className="min-w-0">
                  {b.document ? (
                    <Link href={`/documents/${b.document.id}`} className="font-bold text-sm text-navy hover:text-gold block truncate">
                      {b.document.title}
                    </Link>
                  ) : b.court_case ? (
                    <Link href="/cases" className="font-bold text-sm text-navy hover:text-gold block truncate">
                      {b.court_case.case_number} — {b.court_case.case_title}
                    </Link>
                  ) : null}
                  {b.notes && <p className="text-xs text-navy/60 mt-0.5">{b.notes}</p>}
                  <p className="text-[11px] text-navy/45 mt-1">Saved {new Date(b.created_at).toLocaleDateString()}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void onRemove(b.id)}
                  className="btn-secondary !py-1.5 !px-3 !text-xs text-clay border-clay/30"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </DashboardShell>
  );
}
