"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { dictionary, LANGUAGES, type CopyKey, type Lang } from "@/i18n/dictionary";
import { logoutApi } from "@/lib/api";

export { LANGUAGES, type CopyKey, type Lang };

type I18nValue = { lang: Lang; setLang: (lang: Lang) => void; t: (key: CopyKey) => string };
type Theme = "light" | "dark";
type ThemeValue = { theme: Theme; toggleTheme: () => void; setTheme: (theme: Theme) => void };
type AuthValue = {
  email: string | null;
  role: string | null;
  fullName: string | null;
  ready: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  setSession: (
    email: string,
    role: string,
    token: string,
    fullName?: string,
    refreshToken?: string | null,
  ) => void;
  clearSession: () => Promise<void>;
};

const I18nContext = createContext<I18nValue | null>(null);
const AuthContext = createContext<AuthValue | null>(null);
const ThemeContext = createContext<ThemeValue | null>(null);

const THEME_KEY = "mizan_theme";

function isLang(value: string | null): value is Lang {
  return value === "en" || value === "am" || value === "om" || value === "ti";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
}

function applyThemeWithSweep(next: Theme, onApplyState: () => void) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as Document & {
    startViewTransition?: (callback: () => void) => { ready: Promise<void> };
  };

  if (!reducedMotion && typeof doc.startViewTransition === "function") {
    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        onApplyState();
      });
    });
    transition.ready
      .then(() => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const maxRadius = Math.hypot(w, h);
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${w}px 0px)`,
              `circle(${maxRadius}px at ${w}px 0px)`,
            ],
          },
          {
            duration: 620,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            pseudoElement: "::view-transition-new(root)",
          },
        );
      })
      .catch(() => null);
    return;
  }

  if (!reducedMotion) {
    document.documentElement.classList.remove("theme-sweep-fallback");
    void document.documentElement.offsetWidth;
    document.documentElement.classList.add("theme-sweep-fallback");
    window.setTimeout(() => document.documentElement.classList.remove("theme-sweep-fallback"), 650);
  }
  onApplyState();
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
        },
      }),
  );
  const [lang, setLangState] = useState<Lang>("en");
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [fullName, setFullName] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const storedTheme = localStorage.getItem(THEME_KEY);
    const initial: Theme =
      storedTheme === "dark" || storedTheme === "light"
        ? storedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    setThemeState(initial);
    applyTheme(initial);

    const storedLang = localStorage.getItem("mizan_lang");
    if (isLang(storedLang)) setLangState(storedLang);
    setEmail(localStorage.getItem("mizan_email"));
    setRole(localStorage.getItem("mizan_role"));
    setFullName(localStorage.getItem("mizan_name"));
    setReady(true);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const themeValue = useMemo<ThemeValue>(
    () => ({
      theme,
      setTheme: (next) => {
        applyThemeWithSweep(next, () => {
          localStorage.setItem(THEME_KEY, next);
          setThemeState(next);
          applyTheme(next);
        });
      },
      toggleTheme: () => {
        const next: Theme = theme === "dark" ? "light" : "dark";
        applyThemeWithSweep(next, () => {
          localStorage.setItem(THEME_KEY, next);
          setThemeState(next);
          applyTheme(next);
        });
      },
    }),
    [theme],
  );

  const i18n = useMemo<I18nValue>(
    () => ({
      lang,
      setLang: (next) => {
        if (!isLang(next)) return;
        localStorage.setItem("mizan_lang", next);
        setLangState(next);
      },
      t: (key) => dictionary[key][lang],
    }),
    [lang],
  );

  const auth = useMemo<AuthValue>(
    () => ({
      email,
      role,
      fullName,
      ready,
      isAdmin: role === "admin" || role === "super_admin",
      isSuperAdmin: role === "super_admin",
      setSession: (nextEmail, nextRole, token, name = "", refreshToken = null) => {
        localStorage.setItem("mizan_email", nextEmail);
        localStorage.setItem("mizan_role", nextRole);
        localStorage.setItem("mizan_token", token);
        localStorage.setItem("mizan_name", name);
        if (refreshToken) localStorage.setItem("mizan_refresh_token", refreshToken);
        setEmail(nextEmail);
        setRole(nextRole);
        setFullName(name);
      },
      clearSession: async () => {
        const refresh = localStorage.getItem("mizan_refresh_token");
        try {
          await logoutApi(refresh);
        } catch {
          // ignore network errors on sign-out
        }
        for (const k of ["mizan_email", "mizan_role", "mizan_token", "mizan_refresh_token", "mizan_name"]) {
          localStorage.removeItem(k);
        }
        setEmail(null);
        setRole(null);
        setFullName(null);
      },
    }),
    [email, role, fullName, ready],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeContext.Provider value={themeValue}>
        <I18nContext.Provider value={i18n}>
          <AuthContext.Provider value={auth}>{children}</AuthContext.Provider>
        </I18nContext.Provider>
      </ThemeContext.Provider>
    </QueryClientProvider>
  );
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be inside Providers");
  return value;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be inside Providers");
  return value;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be inside Providers");
  return value;
}
