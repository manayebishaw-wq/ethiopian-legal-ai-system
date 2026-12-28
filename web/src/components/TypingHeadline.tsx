"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "./Providers";
import type { Lang } from "./Providers";

/**
 * Types the hero headline out, holds it, erases it and types the next phrase.
 * The first phrase is the product name so the server-rendered markup already
 * carries the real headline; reduced-motion visitors just see it statically.
 */

const PHRASES: Record<Lang, string[]> = {
  en: [
    "Ethiopian Legal Document Search",
    "Constitutions, proclamations & codes",
    "Ask in English, Amharic, Afaan Oromoo or Tigrinya",
  ],
  am: [
    "የኢትዮጵያ ሕጋዊ ሰነድ ፍለጋ",
    "ሕገ መንግሥት፣ አዋጆችና ሕጎች",
    "በአማርኛ፣ በእንግሊዝኛ ወይም በኦሮምኛ ይጠይቁ",
  ],
  om: [
    "Barbaacha Galmee Seeraa Itoophiyaa",
    "Heera, labsii fi seerota",
    "Afaan Ingiliffaa, Amaariffaa yookaan Oromootiin gaafadhu",
  ],
  ti: [
    "ናይ ኢትዮጵያ ሕጋዊ ሰነድ ምድላይ",
    "ሕገ መንግስቲ፣ ኣዋጅታትን ሕግታትን",
    "ብእንግሊዝኛ፣ ብኣማርኛ ወይ ብትግርኛ ሕተት",
  ],
};

export function TypingHeadline({ className = "" }: { className?: string }) {
  const { lang } = useI18n();
  const phrases = PHRASES[lang] ?? PHRASES.en;

  const [text, setText] = useState(phrases[0]);
  const [reduced, setReduced] = useState(false);
  const indexRef = useRef(0);

  // Start at the product name so SSR/SEO and the first paint both show it.
  useEffect(() => {
    setText(phrases[0]);
    indexRef.current = 0;
  }, [phrases]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      return;
    }

    let timer = 0;
    let cancelled = false;
    const list = phrases;
    let phraseIndex = 0;
    let charIndex = list[0].length;
    let deleting = false;

    const tick = () => {
      if (cancelled) return;
      const phrase = list[phraseIndex];

      if (!deleting) {
        charIndex += 1;
        setText(phrase.slice(0, charIndex));
        if (charIndex >= phrase.length) {
          deleting = true;
          timer = window.setTimeout(tick, 2600);
          return;
        }
        timer = window.setTimeout(tick, 42);
        return;
      }

      charIndex -= 1;
      setText(phrase.slice(0, Math.max(0, charIndex)));
      if (charIndex <= 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % list.length;
        indexRef.current = phraseIndex;
        timer = window.setTimeout(tick, 320);
        return;
      }
      timer = window.setTimeout(tick, 18);
    };

    // Erase the initial phrase first, then cycle through the rest.
    timer = window.setTimeout(tick, 2000);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phrases]);

  return (
    <h1
      aria-label={phrases[0]}
      className={`min-h-[2.15em] max-w-3xl text-[1.7rem] font-bold leading-[1.12] tracking-tight sm:text-[2.6rem] lg:text-[3.1rem] ${className}`}
    >
      <span aria-hidden="true">{text}</span>
      {!reduced && <span aria-hidden="true" className="typing-caret" />}
    </h1>
  );
}
