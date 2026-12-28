"use client";

import { Settings } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { useI18n, useTheme } from "@/components/Providers";
import { updateMe } from "@/lib/api";

export default function DashboardSettingsPage() {
  const { lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();

  async function onLangChange(next: "en" | "am") {
    setLang(next);
    try {
      await updateMe({ preferred_language: next });
    } catch {
      // ignore if offline
    }
  }

  return (
    <DashboardShell>
      <div className="glass rounded-3xl p-6 space-y-6 max-w-2xl">
        <div className="flex items-center gap-2.5">
          <Settings className="h-5 w-5 text-gold" />
          <h1 className="text-xl font-bold text-navy">Interface &amp; Language Settings</h1>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-navy/60">Application Language</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => void onLangChange("en")}
              className={lang === "en" ? "btn-primary !py-2 !text-xs" : "btn-secondary !py-2 !text-xs"}
            >
              English (EN)
            </button>
            <button
              type="button"
              onClick={() => void onLangChange("am")}
              className={lang === "am" ? "btn-primary !py-2 !text-xs" : "btn-secondary !py-2 !text-xs"}
            >
              አማርኛ (Amharic)
            </button>
          </div>
          <p className="text-xs text-navy/55">
            Note: Legal document original text and citations are always preserved in their authoritative language.
          </p>
        </div>

        <div className="space-y-2 border-t border-navy/10 pt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-navy/60">Color Theme</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={theme === "light" ? "btn-primary !py-2 !text-xs" : "btn-secondary !py-2 !text-xs"}
            >
              Light Mode (Navy &amp; White)
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={theme === "dark" ? "btn-primary !py-2 !text-xs" : "btn-secondary !py-2 !text-xs"}
            >
              Dark Mode (Obsidian Navy)
            </button>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
