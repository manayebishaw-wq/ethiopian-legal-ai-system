"use client";

import Link from "next/link";
import { useState } from "react";
import { useI18n } from "./Providers";
import { LegalDocs3D } from "./LegalDocs3D";
import type { CopyKey } from "./Providers";

type Props = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  /** small line under the form, e.g. "already have an account?" */
  footer?: React.ReactNode;
};

/**
 * Shared shell for /login and /register.
 * Left panel is a live 3D legal-document scene on the pine gradient;
 * right panel holds the form inside the same glass card.
 */
export function AuthShell({ title, subtitle, children, footer }: Props) {
  const { t } = useI18n();

  return (
    <div className="flex min-h-[70vh] items-center justify-center py-6">
      <div className="w-full max-w-4xl animate-fade-up">
        <div className="glass overflow-hidden rounded-4xl shadow-card-lg">
          <div className="grid lg:grid-cols-[1.05fr_1fr]">

            {/* ── 3D scene panel ─────────────────────────────────────── */}
            <div className="relative isolate min-h-[150px] overflow-hidden bg-pine-gradient px-8 py-8 text-white sm:min-h-[220px] lg:min-h-[560px]">
              <div className="auth-scene pointer-events-none absolute inset-0">
                <LegalDocs3D variant="auth" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-pine-solid/80 via-transparent to-transparent lg:bg-gradient-to-r" />

              <div className="relative flex h-full flex-col justify-between gap-10">
                <Link href="/" className="inline-flex items-center gap-3 self-start">
                  <span className="auth-mark flex h-11 w-11 items-center justify-center rounded-2xl bg-gold/15 text-xl ring-1 ring-gold/40">
                    ⚖
                  </span>
                  <span className="text-xs font-bold uppercase tracking-[.22em] text-gold">Mizan</span>
                </Link>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[.18em] text-gold">
                    {t("product")}
                  </p>
                  <h2 className="mt-3 hidden max-w-xs text-2xl font-bold leading-tight sm:block">
                    {t("tagline")}
                  </h2>
                  <p className="mt-4 hidden max-w-xs text-xs leading-relaxed text-white/55 lg:block">
                    {t("disclaimer")}
                  </p>
                </div>
              </div>
            </div>

            {/* ── Form panel ─────────────────────────────────────────── */}
            <div className="bg-surface/60 px-6 py-10 sm:px-10">
              <div className="mx-auto w-full max-w-sm">
                <h1 className="text-2xl font-bold text-pine">{title}</h1>
                <p className="mt-1 text-sm text-pine/50">{subtitle}</p>

                <div className="mt-7">{children}</div>

                {footer && <div className="mt-6 text-center text-xs text-pine/50">{footer}</div>}

                <p className="mt-8 text-center">
                  <Link
                    href="/"
                    className="text-xs text-pine/35 transition-colors hover:text-pine"
                  >
                    {t("backToSearch")}
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const authLinkClass =
  "font-semibold text-gold underline-offset-2 hover:underline";

/** Reusable password field with show/hide. */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder = "••••••••",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-pine/55"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          required
          className="input-base pr-11"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setShown((v) => !v)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-pine/35 transition-colors hover:text-pine"
          aria-label={shown ? t("hidePassword") : t("showPassword")}
          aria-pressed={shown}
        >
          {shown ? (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          ) : (
            <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
