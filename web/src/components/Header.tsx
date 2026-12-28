"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe, Menu, Mic, Moon, Scale, ShieldCheck, Sun, User as UserIcon, X } from "lucide-react";
import { LANGUAGES, useAuth, useI18n, useTheme, type CopyKey } from "./Providers";

const NAV_LINKS: { href: string; label: CopyKey }[] = [
  { href: "/", label: "navHome" },
  { href: "/search", label: "navSearch" },
  { href: "/documents", label: "navDocuments" },
  { href: "/categories", label: "navCategories" },
  { href: "/cases", label: "navCases" },
  { href: "/assistant", label: "navAssistant" },
  { href: "/voice", label: "navVoice" },
  { href: "/pricing", label: "navPricing" },
  { href: "/about", label: "navAbout" },
  { href: "/contact", label: "navContact" },
];

/** Four-language picker: a real combobox rather than a row of buttons. */
function LanguageCombobox({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, LANGUAGES.findIndex((l) => l.code === lang)));
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  useEffect(() => {
    setActiveIndex(Math.max(0, LANGUAGES.findIndex((l) => l.code === lang)));
  }, [lang]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = useCallback(
    (index: number) => {
      const next = LANGUAGES[index];
      if (next) setLang(next.code);
      setActiveIndex(index);
      setOpen(false);
      buttonRef.current?.focus();
    },
    [setLang],
  );

  const onButtonKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  };

  const onListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((i) => (i + 1) % LANGUAGES.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((i) => (i - 1 + LANGUAGES.length) % LANGUAGES.length);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(activeIndex);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(LANGUAGES.length - 1);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onButtonKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("appLanguage")}
        title={t("appLanguage")}
        className={`group inline-flex h-9 items-center gap-1.5 rounded-xl border border-navy/15 bg-surface px-2 text-navy/75 transition-colors hover:border-gold/50 hover:text-navy ${
          compact ? "w-full justify-between sm:w-auto sm:justify-start" : ""
        }`}
      >
        <Globe className="h-3.5 w-3.5 text-teal" />
        <span className="text-xs font-semibold">{current.short}</span>
        {compact && <span className="text-[11px] font-medium text-navy/55">{current.native}</span>}
        <ChevronDown
          className={`h-3 w-3 text-navy/45 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t("appLanguage")}
          tabIndex={-1}
          onKeyDown={onListKeyDown}
          className="lang-pop absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-navy/12 bg-surface p-1.5 shadow-card-lg"
          ref={(node) => node?.focus()}
        >
          {LANGUAGES.map((language, index) => {
            const selected = language.code === lang;
            return (
              <button
                key={language.code}
                type="button"
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(index)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                  index === activeIndex ? "bg-navy/8" : ""
                } ${selected ? "text-navy" : "text-navy/70"}`}
              >
                <span
                  className={`grid h-7 w-9 shrink-0 place-items-center rounded-lg text-[11px] font-bold ${
                    selected ? "bg-navy-solid text-white" : "bg-navy/8 text-navy/60"
                  }`}
                >
                  {language.short}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">{language.native}</span>
                  <span className="block truncate text-[11px] text-navy/45">{language.label}</span>
                </span>
                {selected && <Check className="h-4 w-4 shrink-0 text-teal" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Sun/moon switch that slides and rotates between themes. */
function ThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const dark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={dark}
      aria-label={t("theme")}
      title={t("theme")}
      className={`theme-switch ${dark ? "is-dark" : ""}`}
    >
      <span className="theme-switch__icon theme-switch__icon--sun">
        <Sun className="h-3.5 w-3.5" />
      </span>
      <span className="theme-switch__icon theme-switch__icon--moon">
        <Moon className="h-3.5 w-3.5" />
      </span>
      <span className="theme-switch__knob" aria-hidden="true">
        <Sun className="theme-switch__glyph theme-switch__glyph--sun h-3.5 w-3.5" />
        <Moon className="theme-switch__glyph theme-switch__glyph--moon h-3.5 w-3.5" />
      </span>
    </button>
  );
}

export function Header() {
  const { t } = useI18n();
  const auth = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const lastY = useRef(0);

  // Smart bar: slides away while reading downwards, returns on any scroll up.
  useEffect(() => {
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      const delta = y - lastY.current;
      setScrolled(y > 8);
      if (mobileOpen) {
        setHidden(false);
      } else if (y < 96) {
        setHidden(false);
      } else if (delta > 6) {
        setHidden(true);
      } else if (delta < -6) {
        setHidden(false);
      }
      if (Math.abs(delta) > 6) lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobileOpen]);

  // Close the drawer on navigation and lock background scroll while it is open.
  useEffect(() => {
    setMobileOpen(false);
  }, [path]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <header
      className={`site-header sticky top-0 z-40 border-b transition-[transform,background-color,box-shadow,backdrop-filter] duration-300 ${
        hidden ? "-translate-y-full" : "translate-y-0"
      } ${
        scrolled
          ? "border-navy/10 bg-cream/80 shadow-[0_10px_30px_-24px_rgba(7,20,38,.55)] backdrop-blur-xl"
          : "border-transparent bg-cream/60 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        {/* Left-side Toggle List Trigger + Brand */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation list"
            aria-expanded={mobileOpen}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border bg-surface text-navy transition-colors lg:hidden ${
              mobileOpen ? "border-gold/60 text-gold" : "border-navy/15 hover:border-gold/45"
            }`}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-solid text-gold shadow-sm ring-1 ring-gold/30">
              <Scale className="h-5 w-5" />
              <span className="absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase leading-none tracking-[0.2em] text-gold">Mizan · ሚዛን</p>
              <p className="mt-0.5 hidden truncate text-[13px] font-semibold leading-snug text-navy sm:block">
                Ethiopian Legal AI
              </p>
            </div>
          </Link>
        </div>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-0.5 lg:flex">
          {NAV_LINKS.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? "page" : undefined}
              className={`nav-link relative whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                isActive(href) ? "nav-link--active text-white" : "text-navy/75 hover:bg-navy/8 hover:text-navy"
              }`}
            >
              {t(label)}
            </Link>
          ))}
          {auth.email && (
            <Link
              href="/dashboard"
              className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                path.startsWith("/dashboard") ? "bg-teal text-white shadow-sm" : "text-teal hover:bg-teal/10"
              }`}
            >
              {t("navDashboard")}
            </Link>
          )}
          {auth.isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-colors ${
                path.startsWith("/admin") ? "bg-gold text-white shadow-sm" : "text-gold hover:bg-gold/10"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("admin")}
            </Link>
          )}
        </nav>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <ThemeSwitch />
          <div className="hidden sm:block">
            <LanguageCombobox />
          </div>

          {auth.email ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg border border-navy/15 bg-surface px-2.5 py-1.5 text-xs font-medium text-navy hover:border-gold/50"
              >
                <UserIcon className="h-3.5 w-3.5 text-teal" />
                <span className="max-w-[90px] truncate">{auth.fullName || auth.email.split("@")[0]}</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await auth.clearSession();
                  router.push("/");
                }}
                className="btn-secondary !px-3 !py-1.5 !text-xs"
              >
                {t("signOut")}
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link href="/login" className="btn-secondary !px-3 !py-1.5 !text-xs">
                {t("signIn")}
              </Link>
                <Link href="/register" className="btn-primary hidden !px-3 !py-1.5 !text-xs md:inline-flex">
                  {t("register")}
                </Link>
              </div>
          )}
        </div>
      </div>

      {/* Left-side backdrop */}
      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 top-[57px] z-30 bg-navy-deep/40 backdrop-blur-[2px] lg:hidden"
        />
      )}

      {/* Left-side Toggle List Dropdown */}
      <div
        className={`left-dropdown lg:hidden ${
          mobileOpen
            ? "fixed left-3 sm:left-6 top-[62px] max-h-[calc(100vh-76px)] w-[min(21rem,calc(100vw-1.5rem))] overflow-y-auto z-40 rounded-2xl border border-navy/15 bg-cream/95 p-3 shadow-card-lg backdrop-blur-xl"
            : "hidden"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div className="flex flex-col gap-3">
          <nav aria-label="Left navigation list" className="flex flex-col gap-1">
            {NAV_LINKS.map(({ href, label }, index) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                style={{ animationDelay: `${index * 18}ms` }}
                className={`mobile-sheet__link flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  isActive(href) ? "bg-navy-solid text-white" : "bg-surface/80 text-navy hover:bg-navy/8"
                }`}
              >
                <span>{t(label)}</span>
                <span className="text-[11px] opacity-45">→</span>
              </Link>
            ))}
            {auth.email && (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl bg-teal/15 px-3.5 py-2.5 text-sm font-semibold text-teal"
              >
                <span>{t("navDashboard")}</span>
                <span className="text-[11px] opacity-65">→</span>
              </Link>
            )}
            {auth.isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl bg-gold/15 px-3.5 py-2.5 text-sm font-semibold text-gold"
              >
                <span>{t("admin")}</span>
                <span className="text-[11px] opacity-65">→</span>
              </Link>
            )}
          </nav>

          <div className="rounded-xl border border-navy/10 bg-surface p-2.5">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-navy/45">{t("appLanguage")}</p>
            <LanguageCombobox compact />
          </div>

          <Link
            href="/voice"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-center gap-2 rounded-xl bg-navy-solid px-4 py-2.5 text-sm font-semibold text-white"
          >
            <Mic className="h-4 w-4 text-gold" /> {t("voiceAssistant")}
          </Link>

          <div className="flex gap-2 border-t border-navy/10 pt-3">
            {auth.email ? (
              <button
                type="button"
                onClick={async () => {
                  await auth.clearSession();
                  setMobileOpen(false);
                  router.push("/");
                }}
                className="btn-secondary w-full !py-2 !text-xs"
              >
                {t("signOut")}
              </button>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-secondary flex-1 !py-2 !text-xs"
                >
                  {t("signIn")}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary flex-1 !py-2 !text-xs"
                >
                  {t("register")}
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
