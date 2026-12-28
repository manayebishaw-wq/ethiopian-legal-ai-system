import { SearchExperience } from "@/components/SearchExperience";

export default function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string; category?: string; type?: string; volume?: string };
}) {
  return (
    <SearchExperience
      initialQuery={searchParams.q || ""}
      initialCategory={searchParams.category || ""}
      initialType={searchParams.type || ""}
      initialVolume={searchParams.volume || ""}
    />
  );
}
