"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Mic, Search, Square, X } from "lucide-react";
import { ApiError, transcribeVoice } from "@/lib/api";
import { UpgradePromptCard } from "./UpgradePromptCard";

type Props = {
  onSearchTranscript: (transcript: string, detectedLanguage?: string) => void;
  onCancel?: () => void;
};

export function VoiceRecorderPanel({ onSearchTranscript, onCancel }: Props) {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [detectedLang, setDetectedLang] = useState("");
  const [backendUsed, setBackendUsed] = useState("");
  const [disclaimer, setDisclaimer] = useState("");
  const [error, setError] = useState<unknown>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [recording]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  async function startRecording() {
    setError(null);
    setTranscript("");
    setSeconds(0);
    cancelledRef.current = false;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("Audio recording is not supported in this browser environment.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
          ? "audio/mp4"
          : "";
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
        setRecording(false);
        if (cancelledRef.current) return;

        const actualMime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: actualMime });
        if (blob.size < 200) {
          setError("The audio recording was empty or too short. Please try again.");
          return;
        }
        const ext = actualMime.includes("mp4") ? "m4a" : actualMime.includes("wav") ? "wav" : "webm";

        setProcessing(true);
        try {
          const res = await transcribeVoice(blob, `voice_query.${ext}`);
          setTranscript(res.transcript);
          setDetectedLang(res.detected_language);
          setBackendUsed(res.backend);
          setDisclaimer(res.disclaimer);
        } catch (err) {
          setError(err);
        } finally {
          setProcessing(false);
        }
      };

      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone permission denied or unavailable. Allow microphone access in browser settings.");
    }
  }

  function stopRecording() {
    if (recorderRef.current && recording) {
      cancelledRef.current = false;
      recorderRef.current.stop();
    }
  }

  function cancelRecording() {
    cancelledRef.current = true;
    if (recorderRef.current && recording) {
      recorderRef.current.stop();
    }
    setRecording(false);
    setSeconds(0);
    setTranscript("");
    setError(null);
    onCancel?.();
  }

  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-4 py-4">
        <div className="relative flex items-center justify-center">
          {recording && (
            <>
              <span className="animate-pulse-ring absolute h-24 w-24 rounded-full bg-clay/25" />
              <span className="animate-pulse-ring absolute h-28 w-28 rounded-full bg-gold/20" />
            </>
          )}
          <button
            type="button"
            disabled={processing}
            onClick={recording ? stopRecording : startRecording}
            className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full shadow-card-lg transition-all ${
              recording
                ? "bg-clay text-white hover:opacity-90"
                : processing
                  ? "bg-gold text-white"
                  : "bg-navy-solid text-white hover:bg-navy-mid"
            }`}
            aria-label={recording ? "Stop recording" : "Start recording"}
          >
            {processing ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : recording ? (
              <Square className="h-7 w-7 fill-current" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </button>
        </div>

        <div className="text-center">
          {recording && (
            <div className="space-y-1">
              <p className="text-sm font-bold text-clay">Recording… {formattedTime}</p>
              <p className="text-xs text-navy/60">Speak your legal question clearly in English or Amharic.</p>
            </div>
          )}
          {processing && (
            <p className="text-sm font-semibold text-gold">Transcribing audio with Whisper…</p>
          )}
          {!recording && !processing && !transcript && (
            <p className="text-sm text-navy/65">Tap the microphone to record a legal query.</p>
          )}
        </div>

        {recording && (
          <div className="flex gap-2">
            <button type="button" onClick={stopRecording} className="btn-primary !py-2 !px-4 !text-xs">
              <Square className="h-3.5 w-3.5 fill-current" /> Stop &amp; Transcribe
            </button>
            <button type="button" onClick={cancelRecording} className="btn-secondary !py-2 !px-4 !text-xs">
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
          </div>
        )}
      </div>

      {error instanceof ApiError && error.status === 402 ? (
        <UpgradePromptCard error={error} />
      ) : error ? (
        <div className="flex items-start gap-2.5 rounded-2xl border border-clay/30 bg-clay/10 p-4 text-sm text-clay">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <p>{error instanceof Error ? error.message : String(error)}</p>
        </div>
      ) : null}

      {transcript && !processing && (
        <div className="rounded-2xl border border-teal/30 bg-teal/5 p-4 space-y-3 animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal">
              <CheckCircle2 className="h-4 w-4" />
              Review Transcription ({detectedLang.toUpperCase()} · {backendUsed})
            </span>
          </div>
          <textarea
            rows={3}
            className="input-base"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
          />
          {disclaimer && <p className="text-[11px] text-navy/60">{disclaimer}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSearchTranscript(transcript.trim(), detectedLang)}
              disabled={transcript.trim().length < 2}
              className="btn-primary !py-2 !text-xs"
            >
              <Search className="h-3.5 w-3.5" /> Search Legal Repository
            </button>
            <button type="button" onClick={startRecording} className="btn-secondary !py-2 !text-xs">
              Re-record
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
