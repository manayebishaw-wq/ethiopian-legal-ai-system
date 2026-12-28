"use client";

/**
 * Wrap the query terms inside `text` in <mark>.
 *
 * Terms are matched with unicode property escapes so Amharic (Ethiopic) words
 * highlight as well as Latin ones, and every comparison uses a non-global
 * regex so `test()` stays stateless across split parts.
 */
export function Highlight({ text, query }: { text: string; query: string }) {
  const tokens = Array.from(
    new Set((query.match(/\p{L}[\p{L}\p{N}]*/gu) ?? []).filter((word) => word.length >= 2)),
  ).slice(0, 8);

  if (!tokens.length) return <>{text}</>;

  const escaped = tokens.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const splitter = new RegExp(`(${escaped.join("|")})`, "giu");
  const exact = new RegExp(`^(?:${escaped.join("|")})$`, "iu");

  return (
    <>
      {text.split(splitter).map((part, index) =>
        exact.test(part) ? (
          <mark
            key={index}
            className="rounded bg-gold/25 px-0.5 font-semibold text-pine not-italic dark:bg-gold/30"
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export function countMatches(text: string, query: string): number {
  const tokens = Array.from(
    new Set((query.match(/\p{L}[\p{L}\p{N}]*/gu) ?? []).filter((word) => word.length >= 2)),
  ).slice(0, 8);
  if (!tokens.length) return 0;
  const escaped = tokens.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return (text.match(new RegExp(escaped.join("|"), "giu")) ?? []).length;
}
