import { DocumentsCatalogView } from "@/components/DocumentsCatalogView";

export default function DocumentsPage({
  searchParams,
}: {
  searchParams: { category?: string; sort?: string; document_type?: string; volume?: string };
}) {
  return (
    <DocumentsCatalogView
      initialCategory={searchParams.category || ""}
      initialSort={searchParams.sort || "newest"}
      initialType={searchParams.document_type || ""}
      initialVolume={searchParams.volume || ""}
    />
  );
}
