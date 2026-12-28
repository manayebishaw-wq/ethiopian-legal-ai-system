/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "rgb(var(--navy) / <alpha-value>)",
          solid: "rgb(var(--navy-solid) / <alpha-value>)",
          deep: "#081426",
          mid: "#102849",
          soft: "#1B3B66",
        },
        // Keep `pine` mapped to navy so any legacy class references stay visually unified
        pine: {
          DEFAULT: "rgb(var(--navy) / <alpha-value>)",
          solid: "rgb(var(--navy-solid) / <alpha-value>)",
        },
        ink: "rgb(var(--navy) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        paper: "rgb(var(--paper) / <alpha-value>)",
        cream: "rgb(var(--cream) / <alpha-value>)",
        ash: "rgb(var(--ash) / <alpha-value>)",
        gold: {
          DEFAULT: "rgb(var(--gold) / <alpha-value>)",
          bright: "#DFB864",
          dark: "#9B7329",
        },
        teal: {
          DEFAULT: "rgb(var(--teal) / <alpha-value>)",
          soft: "#149B9A",
        },
        clay: "#B91C1C",
      },
      fontFamily: {
        sans: [
          "Noto Sans Ethiopic",
          "Nyala",
          "Ebrima",
          "Segoe UI",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
        mono: ["JetBrains Mono", "Consolas", "ui-monospace", "monospace"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      backgroundImage: {
        "navy-gradient":
          "linear-gradient(135deg, #071426 0%, #0D2342 55%, #16365E 100%)",
        "pine-gradient":
          "linear-gradient(135deg, #071426 0%, #0D2342 55%, #16365E 100%)",
      },
      boxShadow: {
        card: "0 1px 3px rgba(7,20,38,.05), 0 8px 24px rgba(7,20,38,.07)",
        "card-lg": "0 6px 14px rgba(7,20,38,.07), 0 22px 48px rgba(7,20,38,.12)",
        glow: "0 0 0 3px rgba(198,151,63,.28)",
        inset: "inset 0 1px 2px rgba(7,20,38,.06)",
      },
      animation: {
        "fade-up": "fadeUp .35s ease both",
        "fade-in": "fadeIn .25s ease both",
        "pulse-ring": "pulse-ring 1.15s cubic-bezier(.4,0,.6,1) infinite",
        "ken-burns": "kenBurns 26s ease-in-out infinite alternate",
        shimmer: "shimmer 1.5s infinite",
      },
      keyframes: {
        fadeUp: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "pulse-ring": {
          "0%": { transform: "scale(1)", opacity: ".8" },
          "100%": { transform: "scale(1.6)", opacity: "0" },
        },
        kenBurns: {
          "0%": { transform: "scale(1.0) translate3d(0, 0, 0)" },
          "50%": { transform: "scale(1.055) translate3d(-1.2%, -0.8%, 0)" },
          "100%": { transform: "scale(1.09) translate3d(0.8%, -1.4%, 0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "100% 0" },
          "100%": { backgroundPosition: "-100% 0" },
        },
      },
      opacity: {
        3: "0.03",
        6: "0.06",
        8: "0.08",
        12: "0.12",
        35: "0.35",
        45: "0.45",
      },
    },
  },
  plugins: [],
};
