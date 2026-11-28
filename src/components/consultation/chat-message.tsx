"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Sparkles, UserRound } from "lucide-react";
import type { ConsultationMessage, RiskLevel } from "@/types/health";
import { useI18n } from "@/lib/localization/i18n";
import { Badge } from "@/components/ui";
import { RiskBadge } from "@/components/ui/risk";
import { formatTime } from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";
import { LogoMark } from "@/components/brand/logo";

export function ChatMessage({ message, onPickQuestion }: { message: ConsultationMessage; onPickQuestion?: (q: string) => void }) {
  const { t, intlLocale } = useI18n();
  const time = formatTime(message.createdAt, intlLocale);

  if (message.role === "user") {
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex justify-end gap-3">
        <div className="max-w-[85%] md:max-w-[70%]">
          <div className="rounded-2xl rounded-br-md border border-primary/20 bg-primary/[0.1] px-4 py-3 text-[15px] leading-relaxed whitespace-pre-wrap text-text">{message.content}</div>
          <p className="mt-1 flex items-center justify-end gap-1.5 text-[11px] text-text-3">
            <span>{t("assessment.userReported")}</span>·<span>{time}</span>
          </p>
        </div>
        <span className="mt-1 hidden size-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-text-2 sm:flex" aria-hidden>
          <UserRound className="size-4" />
        </span>
      </motion.div>
    );
  }

  if (message.kind === "emergency") {
    return (
      <div role="alert" className="rounded-2xl border border-emergency/40 bg-emergency/[0.08] px-4 py-3 text-[14px] text-[#ff8593]">
        <p className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-4" aria-hidden /> {t("assistant.emergencyOverride")}
        </p>
        <ul className="mt-1.5 list-inside list-disc text-text-2">
          {message.content.split(",").filter(Boolean).map((r) => (
            <li key={r}>{t(`safety.reason.${r}`)}</li>
          ))}
        </ul>
      </div>
    );
  }

  if (message.kind === "error") {
    const key = message.content === "ai-off" ? "assessment.aiOff" : `assistant.errors.${message.content}`;
    const text = t(key);
    return (
      <div role="status" className="flex gap-3">
        <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-warning/30 bg-warning/10 text-warning" aria-hidden>
          <AlertTriangle className="size-4" />
        </span>
        <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-warning/25 bg-warning/[0.05] px-4 py-3 text-[14px] text-text-2">
          <p className="font-medium text-warning">{t("assistant.errorTitle")}</p>
          <p className="mt-1">{text === key ? t("assistant.errors.unavailable") : text}</p>
        </div>
      </div>
    );
  }

  const followUps = (message.meta?.followUps as string[] | undefined) ?? [];
  const demo = Boolean(message.meta?.demo);
  const risk = message.meta?.risk as RiskLevel | undefined;

  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
      <span className="mt-1 shrink-0" aria-hidden>
        <LogoMark className="size-8" />
      </span>
      <div className="min-w-0 max-w-[90%] md:max-w-[78%]">
        <div className="rounded-2xl rounded-bl-md border border-line bg-surface px-4 py-3.5">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <Badge tone={demo ? "violet" : "primary"}>
              <Sparkles className="size-3" aria-hidden /> {demo ? t("assistant.demoBadge") : t("assistant.aiBadge")}
            </Badge>
            {risk && risk !== "GREEN" && <RiskBadge level={risk} />}
          </div>
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-text">{message.content}</p>
          {followUps.length > 0 && (
            <ul className="mt-3 space-y-1.5 border-t border-line pt-3">
              {followUps.map((q) => (
                <li key={q}>
                  <button type="button" onClick={() => onPickQuestion?.(q)} className={cn("w-full rounded-xl border border-line bg-bg/50 px-3 py-2 text-left text-[14px] text-text-2 transition-colors hover:border-primary/30 hover:text-text")}>
                    {q}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="mt-1 text-[11px] text-text-3">{time}</p>
      </div>
    </motion.div>
  );
}
