"use client";

import { useState } from "react";
import { BODY_REGIONS } from "@/config/body-regions";
import { BODY_PARTS, TORSO_DEPTH, TORSO_PROFILE } from "./body-geometry";
import { cn } from "@/lib/utils/cn";

/**
 * Lightweight SVG body map — a projection of the same geometry used by the 3D model.
 * Used on low-power devices, without WebGL, and as a static hero fallback.
 */

const S = 260; // px per metre
const W = 0.9 * S;
const H = 1.84 * S;
const TOP = 1.8;

export function BodyMap2D({ view, layer = "external", selected = [], onToggle, labelFor = (id) => id, className, decorative }: {
  view: "front" | "back";
  layer?: "external" | "internal";
  selected?: string[];
  onToggle?: (id: string) => void;
  labelFor?: (id: string) => string;
  className?: string;
  decorative?: boolean;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const sx = (x: number) => W / 2 + (view === "front" ? x : -x) * S;
  const sy = (y: number) => (TOP - y) * S + 8;
  void TORSO_DEPTH;

  const torso = [...TORSO_PROFILE.map(([r, y]) => `${sx(r)},${sy(y)}`), ...[...TORSO_PROFILE].reverse().map(([r, y]) => `${sx(-r)},${sy(y)}`)].join(" ");

  const regions = BODY_REGIONS.filter((r) => r.layer === layer && (r.view === "both" || r.view === view || layer === "internal"));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("h-full w-full", className)} role={decorative ? "img" : "group"} aria-hidden={decorative || undefined}>
      <defs>
        <linearGradient id="body-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16243a" />
          <stop offset="1" stopColor="#0d1522" />
        </linearGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g fill="url(#body-fill)" stroke="#53D8E8" strokeOpacity="0.45" strokeWidth="1.2">
        <polygon points={torso} />
        {BODY_PARTS.map((p, i) => {
          if (p.kind === "blob") return <ellipse key={i} cx={sx(p.c[0])} cy={sy(p.c[1])} rx={p.r[0] * S} ry={p.r[1] * S} />;
          const ax = sx(p.a[0]);
          const ay = sy(p.a[1]);
          const bx = sx(p.b[0]);
          const by = sy(p.b[1]);
          const len = Math.hypot(bx - ax, by - ay) || 1;
          const nx = -(by - ay) / len;
          const ny = (bx - ax) / len;
          const pts = [
            [ax + nx * p.rTop * S, ay + ny * p.rTop * S],
            [bx + nx * p.rBottom * S, by + ny * p.rBottom * S],
            [bx - nx * p.rBottom * S, by - ny * p.rBottom * S],
            [ax - nx * p.rTop * S, ay - ny * p.rTop * S],
          ];
          return <polygon key={i} points={pts.map((q) => q.join(",")).join(" ")} />;
        })}
      </g>
      {!decorative &&
        regions.map((r) => {
          const isSel = selected.includes(r.id);
          const isHover = hover === r.id;
          const label = labelFor(r.id);
          return (
            <g
              key={r.id}
              role="button"
              tabIndex={0}
              aria-pressed={isSel}
              aria-label={label}
              onClick={() => onToggle?.(r.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onToggle?.(r.id);
                }
              }}
              onMouseEnter={() => setHover(r.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(r.id)}
              onBlur={() => setHover(null)}
              className="cursor-pointer outline-none"
            >
              <title>{label}</title>
              {r.shapes.map((s, i) => (
                <ellipse
                  key={i}
                  cx={sx(s.c[0])}
                  cy={sy(s.c[1])}
                  rx={Math.max(s.r[0] * S, 9)}
                  ry={Math.max(s.r[1] * S, 9)}
                  fill={isSel ? "#53D8E8" : "#8A83FF"}
                  fillOpacity={isSel ? 0.55 : isHover ? 0.35 : layer === "internal" ? 0.18 : 0.04}
                  stroke={isSel || isHover ? "#7fe6f1" : "transparent"}
                  strokeWidth={1.5}
                  filter={isSel ? "url(#glow)" : undefined}
                />
              ))}
            </g>
          );
        })}
    </svg>
  );
}
