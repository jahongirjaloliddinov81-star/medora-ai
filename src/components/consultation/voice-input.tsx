"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { motion } from "framer-motion";
import { useI18n } from "@/lib/localization/i18n";
import { cn } from "@/lib/utils/cn";

interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Voice input using the browser's speech recognition. Recording only starts on an
 * explicit click, the indicator reflects the real recognition state, and the
 * transcript is placed into the text box for review — it is never sent automatically.
 */
export function VoiceInput({ onTranscript, className }: { onTranscript: (text: string) => void; className?: string }) {
  const { t, speechLocale } = useI18n();
  const [state, setState] = useState<"idle" | "listening" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [interim, setInterim] = useState("");
  const rec = useRef<Recognition | null>(null);
  const finalText = useRef("");

  useEffect(() => () => rec.current?.abort(), []);

  const start = () => {
    const Ctor = getRecognition();
    if (!Ctor) {
      setState("error");
      setMessage(t("voice.unsupported"));
      return;
    }
    const r = new Ctor();
    r.lang = speechLocale;
    r.continuous = true;
    r.interimResults = true;
    finalText.current = "";
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]!;
        if (res.isFinal) finalText.current += `${res[0].transcript} `;
        else live += res[0].transcript;
      }
      setInterim(live);
    };
    r.onerror = (e) => {
      setState("error");
      setMessage(e.error === "not-allowed" || e.error === "service-not-allowed" ? t("voice.denied") : t("voice.error"));
    };
    r.onend = () => {
      setState((s) => (s === "error" ? s : "idle"));
      setInterim("");
      const text = finalText.current.trim();
      if (text) {
        onTranscript(text);
        setMessage(t("voice.review"));
      }
    };
    rec.current = r;
    setMessage(null);
    try {
      r.start();
      setState("listening");
    } catch {
      setState("error");
      setMessage(t("voice.error"));
    }
  };

  const stop = () => rec.current?.stop();
  const listening = state === "listening";

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={listening ? stop : start}
          aria-pressed={listening}
          aria-label={listening ? t("voice.stop") : t("voice.start")}
          className={cn(
            "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full border transition-colors",
            listening ? "border-emergency/50 bg-emergency/15 text-[#ff8593]" : "border-line bg-surface-2 text-text-2 hover:border-primary/40 hover:text-primary",
          )}
        >
          {listening && <motion.span className="absolute inset-0 rounded-full border border-emergency/40" animate={{ scale: [1, 1.35], opacity: [0.6, 0] }} transition={{ duration: 1.3, repeat: Infinity }} aria-hidden />}
          {listening ? <Square className="size-4 fill-current" /> : <Mic className="size-5" />}
        </button>
        {listening ? (
          <div className="flex min-w-0 items-center gap-3" aria-live="polite">
            <span className="flex h-6 items-end gap-0.5" aria-hidden>
              {[0, 1, 2, 3, 4].map((i) => (
                <motion.span key={i} className="w-1 rounded-full bg-[#ff8593]" animate={{ height: ["30%", "100%", "45%"] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12 }} />
              ))}
            </span>
            <span className="truncate text-[13px] text-text-2">{interim || t("voice.listening")}</span>
          </div>
        ) : (
          <span className="text-[12px] text-text-3">{t("voice.langNote")}</span>
        )}
      </div>
      {message && (
        <p role="status" className={cn("text-[12px]", state === "error" ? "text-warning" : "text-primary")}>
          {message}
        </p>
      )}
    </div>
  );
}
