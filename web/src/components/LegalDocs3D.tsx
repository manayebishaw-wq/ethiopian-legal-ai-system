import type { CSSProperties } from "react";

type Sheet = {
  className: string;
  style: CSSProperties;
  delay: string;
  lines: number[];
  /** extra fade for sheets that sit behind text */
  faint?: boolean;
};

type Variant = "hero" | "auth" | "page";

type Props = {
  /** hero = backdrop for the home search hero, auth = centrepiece for sign-in pages, page = soft full-page layer */
  variant?: Variant;
  className?: string;
};

const HERO_SHEETS: Sheet[] = [
  {
    className: "left-[2%] top-[18%] h-[54%] w-[20%]",
    style: { transform: "translateZ(-120px) rotateY(22deg) rotateX(8deg) rotateZ(-4deg)", opacity: 0.35 },
    delay: "-3s",
    lines: [86, 62, 74, 48, 66],
    faint: true,
  },
  {
    className: "left-[46%] top-[4%] h-[64%] w-[26%]",
    style: { transform: "translateZ(-60px) rotateY(-26deg) rotateX(7deg) rotateZ(2deg)", opacity: 0.6 },
    delay: "-2s",
    lines: [92, 78, 86, 64, 74, 52],
  },
  {
    className: "left-[58%] top-[24%] h-[68%] w-[28%]",
    style: { transform: "translateZ(10px) rotateY(-18deg) rotateX(5deg) rotateZ(-5deg)", opacity: 0.85 },
    delay: "-5s",
    lines: [96, 70, 88, 82, 58, 90, 60],
  },
  {
    className: "left-[37%] top-[16%] h-[50%] w-[20%]",
    style: { transform: "translateZ(90px) rotateY(-30deg) rotateX(9deg) rotateZ(6deg)", opacity: 0.92 },
    delay: "-7s",
    lines: [84, 62, 74, 48],
  },
  {
    className: "left-[76%] top-[10%] h-[46%] w-[18%]",
    style: { transform: "translateZ(-30px) rotateY(-38deg) rotateX(10deg) rotateZ(-2deg)", opacity: 0.5 },
    delay: "-9s",
    lines: [80, 58, 70, 44],
  },
];

const AUTH_SHEETS: Sheet[] = [
  {
    className: "left-[6%] top-[12%] h-[46%] w-[30%]",
    style: { transform: "translateZ(-80px) rotateY(20deg) rotateX(8deg) rotateZ(-6deg)", opacity: 0.5 },
    delay: "-4s",
    lines: [86, 62, 74, 48],
  },
  {
    className: "left-[34%] top-[26%] h-[58%] w-[36%]",
    style: { transform: "translateZ(20px) rotateY(-14deg) rotateX(6deg) rotateZ(3deg)", opacity: 0.92 },
    delay: "-6s",
    lines: [92, 70, 84, 58, 76, 50],
  },
  {
    className: "left-[62%] top-[14%] h-[44%] w-[28%]",
    style: { transform: "translateZ(-40px) rotateY(-32deg) rotateX(9deg) rotateZ(-4deg)", opacity: 0.55 },
    delay: "-8s",
    lines: [78, 56, 68, 42],
  },
];

const PAGE_SHEETS: Sheet[] = [
  {
    className: "left-[64%] top-[8%] h-[42vh] w-[26vw]",
    style: { transform: "translateZ(-160px) rotateY(-22deg) rotateX(10deg) rotateZ(3deg)", opacity: 0.35 },
    delay: "-2s",
    lines: [90, 72, 84, 60, 70],
  },
  {
    className: "left-[78%] top-[36%] h-[46vh] w-[24vw]",
    style: { transform: "translateZ(-90px) rotateY(-16deg) rotateX(8deg) rotateZ(-4deg)", opacity: 0.45 },
    delay: "-6s",
    lines: [92, 66, 80, 54, 74, 58],
  },
  {
    className: "left-[56%] top-[52%] h-[38vh] w-[20vw]",
    style: { transform: "translateZ(-20px) rotateY(-28deg) rotateX(9deg) rotateZ(5deg)", opacity: 0.3 },
    delay: "-10s",
    lines: [84, 60, 72, 46],
  },
];

const SHEETS: Record<Variant, Sheet[]> = {
  hero: HERO_SHEETS,
  auth: AUTH_SHEETS,
  page: PAGE_SHEETS,
};

export function LegalDocs3D({ variant = "hero", className = "" }: Props) {
  const wrapper =
    variant === "page"
      ? "opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
      : "";

  return (
    <div
      aria-hidden="true"
      className={`scene3d pointer-events-none absolute inset-0 overflow-hidden ${wrapper} ${className}`}
    >
      <div className="scene3d-glow" />

      <div className="scene3d-stage absolute inset-0">
        {SHEETS[variant].map((sheet, index) => (
          <div key={index} className={`doc3d ${sheet.className}`} style={sheet.style}>
            <div className="doc3d-float h-full w-full" style={{ animationDelay: sheet.delay }}>
              <div className={`doc3d-sheet${sheet.faint ? " doc3d-sheet--faint" : ""}`}>
                <div className="doc3d-rule gold mb-3 w-10" />
                <div className="mb-2 h-2.5 w-3/5 rounded-sm bg-pine-solid/25" />
                <div className="space-y-2">
                  {sheet.lines.map((width, line) => (
                    <div key={line} className="doc3d-rule" style={{ width: `${width}%` }} />
                  ))}
                </div>
                <div className="mt-auto h-3 w-2/5 rounded-sm bg-pine-solid/15" />
                {variant !== "page" && <span className="doc3d-crest">⚖</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
