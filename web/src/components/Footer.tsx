"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { useI18n } from "./Providers";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-16 border-t border-navy/15 bg-navy-deep text-white/85">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          {/* Brand */}
          <div className="md:col-span-1 space-y-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 text-gold ring-1 ring-gold/40">
                <Scale className="h-5 w-5" />
              </span>
              <div>
                <p className="font-bold text-white tracking-wide">Mizan · ሚዛን</p>
                <p className="text-[11px] text-gold uppercase tracking-widest">Ethiopian Legal AI</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-white/60">
              AI-powered Ethiopian legal document search, OCR ingestion, RAG assistant, and court case retrieval platform in English and Amharic.
            </p>
          </div>

          {/* Explore */}
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-gold">Platform</p>
            <ul className="space-y-2 text-sm">
              {[
                { href: "/search", label: t("navSearch") },
                { href: "/documents", label: t("navDocuments") },
                { href: "/categories", label: t("navCategories") },
                { href: "/cases", label: t("navCases") },
                { href: "/assistant", label: t("navAssistant") },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-white/65 hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Accounts & Info */}
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-gold">Resources</p>
            <ul className="space-y-2 text-sm">
              {[
                { href: "/pricing", label: t("navPricing") },
                { href: "/about", label: t("navAbout") },
                { href: "/contact", label: t("navContact") },
                { href: "/voice", label: t("voice") },
                { href: "/dashboard", label: t("navDashboard") },
                { href: "/login", label: t("signIn") },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className="text-white/65 hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Notice */}
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-gold">Authenticity Notice</p>
            <p className="text-xs leading-relaxed text-white/60">{t("disclaimer")}</p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/40">
          <span>© {new Date().getFullYear()} Mizan — Ethiopian Legal Intelligence Platform</span>
          <span>PostgreSQL · pgvector HNSW · FastAPI · Next.js · Flutter</span>
        </div>
      </div>
    </footer>
  );
}
