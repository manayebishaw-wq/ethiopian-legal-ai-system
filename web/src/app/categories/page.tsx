"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Scale } from "lucide-react";
import { fetchCategories, fetchMeta } from "@/lib/api";
import { EthiopianLegalSections } from "@/components/EthiopianLegalSections";
import { useI18n } from "@/components/Providers";

export default function CategoriesPage() {
  const { lang } = useI18n();
  const { data: meta } = useQuery({ queryKey: ["meta"], queryFn: fetchMeta });
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Ethiopian Legal Taxonomy</p>
        <h1 className="mt-1 text-3xl font-bold text-navy">Browse by Legal Category</h1>
        <p className="mt-2 max-w-2xl text-sm text-navy/65">
          Explore indexed proclamations, Council of Ministers regulations, directives, and constitutional provisions organized by subject area in English and Amharic.
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-44 shimmer rounded-3xl" />)}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/documents?category=${encodeURIComponent(cat.slug)}`}
              className="glass card-hover rounded-3xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-solid text-gold">
                    <Scale className="h-5 w-5" />
                  </span>
                  <span className="badge-gold">{cat.document_count} documents</span>
                </div>
                <h2 className="text-lg font-bold text-navy">
                  {lang === "am" ? cat.name_am : cat.name_en}
                </h2>
                <p className="text-xs font-medium text-teal">
                  {lang === "am" ? cat.name_en : cat.name_am}
                </p>
                <p className="text-xs leading-relaxed text-navy/65">
                  {lang === "am" ? cat.description_am : cat.description_en}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-navy">
                Explore records <ArrowRight className="h-3.5 w-3.5 text-gold" />
              </span>
            </Link>
          ))}
        </div>
      )}

      <EthiopianLegalSections meta={meta ?? null} />
    </div>
  );
}
