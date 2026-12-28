"use client";

import { searchDocuments } from "@/lib/api";
import { emptyFilters, type SearchHit } from "@/lib/types";
import { VoiceRecorderPanel } from "./VoiceRecorderPanel";

interface VoiceSearchProps {
  onResults?: (results: SearchHit[], query: string) => void;
  onError?: (error: string) => void;
}

export function VoiceSearch({ onResults, onError }: VoiceSearchProps) {
  async function handleSearch(transcript: string) {
    try {
      const res = await searchDocuments(transcript, emptyFilters, 1, 10);
      onResults?.(res.results, transcript);
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Voice search failed");
    }
  }

  return <VoiceRecorderPanel onSearchTranscript={handleSearch} />;
}
