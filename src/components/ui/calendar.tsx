"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "./button";
import { cn } from "@/lib/utils/cn";
import { toISODate } from "@/lib/utils/date";

export function Calendar({ locale, markers, selected, onSelect, labels }: {
  locale: string;
  markers: Record<string, { count: number; tone?: "primary" | "warning" | "danger" }>;
  selected?: string;
  onSelect: (iso: string) => void;
  labels: { prev: string; next: string };
}) {
  const [cursor, setCursor] = useState(() => {
    const d = selected ? new Date(selected) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = toISODate(new Date());

  const { days, weekdays } = useMemo(() => {
    const first = new Date(cursor);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const start = new Date(first);
    start.setDate(1 - offset);
    const list = Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
    const fmt = new Intl.DateTimeFormat(locale, { weekday: "short" });
    const wd = Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)));
    return { days: list, weekdays: wd };
  }, [cursor, locale]);

  const title = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(cursor);

  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <IconButton label={labels.prev} size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
          <ChevronLeft className="size-4" />
        </IconButton>
        <p className="text-[15px] font-semibold capitalize" aria-live="polite">
          {title}
        </p>
        <IconButton label={labels.next} size="sm" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
          <ChevronRight className="size-4" />
        </IconButton>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center" role="grid">
        {weekdays.map((w) => (
          <div key={w} className="pb-1 text-[11px] text-text-3 capitalize" role="columnheader">
            {w}
          </div>
        ))}
        {days.map((d) => {
          const iso = toISODate(d);
          const inMonth = d.getMonth() === cursor.getMonth();
          const m = markers[iso];
          const isSel = iso === selected;
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              aria-selected={isSel}
              aria-label={`${new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(d)}${m ? ` · ${m.count}` : ""}`}
              onClick={() => onSelect(iso)}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center rounded-xl text-[13px] transition-colors",
                inMonth ? "text-text" : "text-text-3/50",
                isSel ? "bg-primary text-primary-ink" : "hover:bg-white/[0.05]",
                iso === today && !isSel && "ring-1 ring-primary/50",
              )}
            >
              {d.getDate()}
              {m && <span className={cn("absolute bottom-1.5 size-1.5 rounded-full", isSel ? "bg-primary-ink" : m.tone === "danger" ? "bg-emergency" : m.tone === "warning" ? "bg-warning" : "bg-primary")} aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
