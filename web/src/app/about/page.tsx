import Link from "next/link";
import { BookOpen, Cpu, Lock, Mic, Scale, ShieldCheck } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="space-y-10 max-w-5xl mx-auto">
      <section className="rounded-4xl bg-navy-gradient p-8 sm:p-12 text-white shadow-card-lg space-y-4">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">About Mizan</p>
        <h1 className="text-3xl font-bold sm:text-4xl">
          AI-Powered Ethiopian Legal Document Search &amp; Case Retrieval
        </h1>
        <p className="max-w-3xl text-sm sm:text-base leading-relaxed text-white/75">
          Mizan is a centralized bilingual legal technology platform designed for Ethiopian lawyers, judges, researchers, law students, government institutions, and citizens. Every search result, OCR passage, and AI assistant citation is strictly grounded in indexed database records with zero fabricated legal authorities.
        </p>
      </section>

      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[
          {
            icon: Scale,
            title: "Authentic Provenance",
            desc: "Tracks document type, proclamation number, publication/effective dates, amendment & repeal status, SHA-256 checksums, and verification status.",
          },
          {
            icon: Cpu,
            title: "Amharic & English OCR",
            desc: "Processes native PDFs with PyMuPDF and scanned PDFs/images via Tesseract & EasyOCR while preserving Ethiopic script and Article boundaries.",
          },
          {
            icon: BookOpen,
            title: "Hybrid Vector + Keyword",
            desc: "Combines pgvector HNSW semantic similarity with PostgreSQL full-text search, trigram matching, RRF fusion, and citation-aware reranking.",
          },
          {
            icon: Mic,
            title: "Multilingual Voice Search",
            desc: "Powered by Whisper speech recognition with editable transcription review before querying the legal collection.",
          },
          {
            icon: ShieldCheck,
            title: "Grounded RAG Assistant",
            desc: "Separates verified facts from interpretation, flags insufficient evidence, and guards against prompt injection inside uploaded documents.",
          },
          {
            icon: Lock,
            title: "Role-Based Security",
            desc: "Enforces Argon2id password hashing, JWT access + rotating refresh tokens, HTTP-only cookies, rate limiting, and audit logs.",
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="glass rounded-3xl p-6 space-y-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy-solid text-gold">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="text-lg font-bold text-navy">{title}</h2>
            <p className="text-xs leading-relaxed text-navy/70">{desc}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/search" className="btn-primary">Start Searching</Link>
        <Link href="/contact" className="btn-secondary">Contact Administrators</Link>
      </div>
    </div>
  );
}
