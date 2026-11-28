"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export interface ChartPoint {
  label: string;
  value: number;
}

const tooltipStyle = {
  background: "#1B2535",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  color: "#F4F7FC",
  fontSize: 12,
  padding: "8px 10px",
};

export function ChartContainer({ title, note, action, children, className, height = 220 }: { title: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; height?: number }) {
  return (
    <figure className={cn("rounded-[var(--radius-lg)] border border-line bg-surface p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <figcaption>
          <p className="text-[15px] font-semibold text-text">{title}</p>
          {note && <p className="mt-0.5 text-[12px] text-text-3">{note}</p>}
        </figcaption>
        {action}
      </div>
      <div className="mt-4" style={{ height }}>
        {children}
      </div>
    </figure>
  );
}

export function AreaMetric({ data, color = "#53D8E8", unit = "", domain, reference, ariaLabel, id }: {
  data: ChartPoint[];
  color?: string;
  unit?: string;
  domain?: [number | "auto", number | "auto"];
  reference?: { y: number; label?: string };
  ariaLabel: string;
  id: string;
}) {
  return (
    <div role="img" aria-label={ariaLabel} className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
          <defs>
            <linearGradient id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.32} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#6f7b8f", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={12} />
          <YAxis domain={domain ?? ["auto", "auto"]} tick={{ fill: "#6f7b8f", fontSize: 11 }} axisLine={false} tickLine={false} width={56} />
          {reference && <ReferenceLine y={reference.y} stroke="#FFBF69" strokeDasharray="4 4" strokeOpacity={0.6} label={reference.label ? { value: reference.label, fill: "#FFBF69", fontSize: 10, position: "insideTopRight" } : undefined} />}
          <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: "rgba(255,255,255,0.15)" }} formatter={(v) => [`${v}${unit}`, ""]} separator="" />
          <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2.2} fill={`url(#g-${id})`} dot={{ r: 3, fill: "#080B12", stroke: color, strokeWidth: 2 }} activeDot={{ r: 5 }} isAnimationActive />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarMetric({ data, color = "#8A83FF", unit = "", ariaLabel, domain }: { data: ChartPoint[]; color?: string; unit?: string; ariaLabel: string; domain?: [number, number] }) {
  return (
    <div role="img" aria-label={ariaLabel} className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
          <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#6f7b8f", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={8} />
          <YAxis domain={domain ?? [0, "auto"]} tick={{ fill: "#6f7b8f", fontSize: 11 }} axisLine={false} tickLine={false} width={56} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v) => [`${v}${unit}`, ""]} separator="" />
          <Bar dataKey="value" fill={color} radius={[6, 6, 2, 2]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
