import type { Metadata, Viewport } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Providers } from "@/components/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Mizan — AI-Powered Ethiopian Legal Document Search & Case Retrieval",
    template: "%s · Mizan Legal AI",
  },
  description:
    "Intelligent bilingual platform for searching, analyzing, and retrieving Ethiopian proclamations, regulations, directives, and court decisions in English and Amharic.",
  keywords: [
    "Ethiopian law",
    "Negarit Gazeta",
    "proclamation",
    "legal AI",
    "Amharic legal search",
    "court cases Ethiopia",
  ],
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#070f1c" },
  ],
};

const themeScript = `(function(){try{var s=localStorage.getItem("mizan_theme");var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <Providers>
          <Header />
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
