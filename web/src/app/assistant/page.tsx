import { AssistantExperience } from "@/components/AssistantExperience";

export default function AssistantPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  return <AssistantExperience initialQuestion={searchParams.q || ""} />;
}
