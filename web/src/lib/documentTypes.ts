import type { Lang } from "@/components/Providers";

/**
 * The seven categories the catalogue exposes, in the order they appear in
 * pickers. `directive` is no longer offered but is kept here so records that
 * were ingested before the catalogue was reorganised still render nicely.
 */
export const DOCUMENT_TYPES = [
  "constitution",
  "proclamation",
  "laws",
  "regulation",
  "case",
  "judgment",
  "other",
] as const;

export type DocumentTypeKey = (typeof DOCUMENT_TYPES)[number];

const LABELS: Record<string, Record<Lang, string>> = {
  constitution: {
    en: "Constitution",
    am: "ሕገ መንግሥት",
    om: "Heera",
    ti: "ሕገ መንግስቲ",
  },
  proclamation: {
    en: "Proclamation",
    am: "አዋጅ",
    om: "Labsii",
    ti: "ኣዋጅ",
  },
  laws: {
    en: "Laws (codes)",
    am: "ሕጎች (ሕገ ነገሥት)",
    om: "Seerota (Koodii)",
    ti: "ሕግታት (ኮድታት)",
  },
  regulation: {
    en: "Regulation",
    am: "ደንብ",
    om: "Danbii",
    ti: "ደንቢ",
  },
  case: {
    en: "Court case",
    am: "የፍርድ ጉዳይ",
    om: "Dhimma murtii",
    ti: "ጉዳይ ፍርዲ",
  },
  judgment: {
    en: "Judgment",
    am: "ፍርድ",
    om: "Murtii",
    ti: "ፍርዲ",
  },
  directive: {
    en: "Directive",
    am: "መመሪያ",
    om: "Qajeelfama",
    ti: "መምርሒ",
  },
  other: {
    en: "Other",
    am: "ሌሎች",
    om: "Kan biraa",
    ti: "ካልእ",
  },
};

const ICONS: Record<string, string> = {
  constitution: "🏛",
  proclamation: "📜",
  laws: "📚",
  regulation: "📋",
  case: "🗂",
  judgment: "⚖",
  directive: "📌",
  other: "📄",
};

const COLORS: Record<string, string> = {
  constitution: "bg-gold/10 text-gold border-gold/30",
  proclamation:
    "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/12 dark:text-blue-300 dark:border-blue-500/30",
  laws: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/12 dark:text-amber-300 dark:border-amber-500/30",
  regulation:
    "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-500/12 dark:text-purple-300 dark:border-purple-500/30",
  case: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/12 dark:text-rose-300 dark:border-rose-500/30",
  judgment:
    "bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/12 dark:text-teal-300 dark:border-teal-500/30",
  directive:
    "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/12 dark:text-orange-300 dark:border-orange-500/30",
  other: "bg-pine/8 text-pine border-pine/15",
};

export function docTypeLabel(type: string, lang: Lang): string {
  return LABELS[type]?.[lang] ?? LABELS.other[lang] ?? type;
}

export function docTypeIcon(type: string): string {
  return ICONS[type] ?? ICONS.other;
}

export function docTypeColor(type: string): string {
  return COLORS[type] ?? COLORS.other;
}

/** Canonical picker options, including any legacy type still present in the corpus. */
export function documentTypeOptions(available: string[] = []): string[] {
  const extra = available.filter((type) => type && !(DOCUMENT_TYPES as readonly string[]).includes(type));
  return [...DOCUMENT_TYPES, ...extra];
}
