"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ConsultationMessage, ConsultationSession, FamilyProfile, RiskLevel } from "@/types/health";
import type { ChatReply, ProfileContext } from "@/lib/ai/schemas";
import { evaluateSafety, maxRisk, type SafetyResult } from "@/lib/medical-safety";
import { postJSON } from "@/lib/api/client";
import { createId } from "@/lib/utils/id";
import { ageFromBirthDate } from "@/lib/utils/date";

interface ChatResponse {
  ok: boolean;
  emergency: boolean;
  safety: SafetyResult;
  data?: ChatReply;
  demo?: boolean;
  error?: string;
}

export interface ConsultationState {
  id: string;
  messages: ConsultationMessage[];
  risk: RiskLevel;
  emergencyReasons: string[] | null;
  sending: boolean;
  readyToSummarize: boolean;
}

function fresh(): ConsultationState {
  return { id: createId(), messages: [], risk: "GREEN", emergencyReasons: null, sending: false, readyToSummarize: false };
}

/**
 * Consultation flow: the rule-based safety layer runs on the client before the request,
 * and again on the server. An emergency stops the conversation immediately.
 */
export function useConsultation({ profile, profileContext, locale, aiAllowed }: { profile?: FamilyProfile; profileContext: ProfileContext; locale: "en" | "uz" | "ru"; aiAllowed: boolean }) {
  const [state, setState] = useState<ConsultationState>(fresh);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const userText = useMemo(() => state.messages.filter((m) => m.role === "user").map((m) => m.content).join("\n"), [state.messages]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || stateRef.current.sending) return;
      const userMsg: ConsultationMessage = { id: createId(), role: "user", content, createdAt: new Date().toISOString(), kind: "text" };
      const history = [...stateRef.current.messages, userMsg];

      // 1) Local safety check — before anything is sent anywhere.
      const allText = history.filter((m) => m.role === "user").map((m) => m.content).join("\n");
      const local = evaluateSafety({
        text: allText,
        symptoms: [],
        regions: [],
        ageYears: ageFromBirthDate(profile?.birthDate),
        ageMonths: profileContext.ageMonths,
        pregnant: profile?.pregnant,
      });
      if (local.emergency) {
        setState((s) => ({ ...s, messages: [...history, { id: createId(), role: "system", kind: "emergency", content: local.reasons.join(","), createdAt: new Date().toISOString() }], risk: "RED", emergencyReasons: local.reasons }));
        return;
      }

      if (!aiAllowed) {
        setState((s) => ({
          ...s,
          messages: [...history, { id: createId(), role: "assistant", kind: "error", content: "ai-off", createdAt: new Date().toISOString() }],
          risk: maxRisk(s.risk, local.level),
        }));
        return;
      }

      setState((s) => ({ ...s, messages: history, sending: true, risk: maxRisk(s.risk, local.level) }));

      // 2) Server: safety again, then AI, then validation + guard.
      const payload = history
        .filter((m) => (m.role === "user" || m.role === "assistant") && m.kind !== "error")
        .slice(-20)
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.content.slice(0, 4000) }));
      const r = await postJSON<ChatResponse>("/api/ai/chat", { messages: payload, profile: profileContext, locale });

      setState((s) => {
        if (!r.ok) return { ...s, sending: false, messages: [...s.messages, { id: createId(), role: "assistant", kind: "error", content: r.error, createdAt: new Date().toISOString() }] };
        if (r.data.emergency) {
          return { ...s, sending: false, risk: "RED", emergencyReasons: r.data.safety.reasons, messages: [...s.messages, { id: createId(), role: "system", kind: "emergency", content: r.data.safety.reasons.join(","), createdAt: new Date().toISOString() }] };
        }
        if (!r.data.ok || !r.data.data) {
          return { ...s, sending: false, messages: [...s.messages, { id: createId(), role: "assistant", kind: "error", content: r.data.error ?? "unavailable", createdAt: new Date().toISOString() }] };
        }
        const reply = r.data.data;
        return {
          ...s,
          sending: false,
          risk: maxRisk(s.risk, r.data.safety.level, reply.suggestedRisk),
          readyToSummarize: s.readyToSummarize || reply.readyToSummarize,
          messages: [
            ...s.messages,
            {
              id: createId(),
              role: "assistant",
              kind: "text",
              content: reply.reply,
              createdAt: new Date().toISOString(),
              meta: { followUps: reply.followUpQuestions, demo: Boolean(r.data.demo), risk: reply.suggestedRisk },
            },
          ],
        };
      });
    },
    [profile, profileContext, locale, aiAllowed],
  );

  const resumeAfterEmergency = useCallback(() => setState((s) => ({ ...s, emergencyReasons: null })), []);
  const reset = useCallback(() => setState(fresh()), []);
  const load = useCallback((session: ConsultationSession) => {
    setState({ id: session.id, messages: session.messages, risk: session.risk ?? "GREEN", emergencyReasons: null, sending: false, readyToSummarize: session.messages.length > 4 });
  }, []);

  const toSession = useCallback(
    (profileId: string, existingCreatedAt?: string): ConsultationSession => {
      const s = stateRef.current;
      const firstUser = s.messages.find((m) => m.role === "user")?.content ?? "";
      const now = new Date().toISOString();
      return { id: s.id, profileId, title: firstUser.slice(0, 80), createdAt: existingCreatedAt ?? s.messages[0]?.createdAt ?? now, updatedAt: now, risk: s.risk, messages: s.messages };
    },
    [],
  );

  return { state, send, reset, load, toSession, resumeAfterEmergency, userText };
}
