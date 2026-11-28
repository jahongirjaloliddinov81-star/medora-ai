import type { HTMLAttributes, ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ── Card ────────────────────────────────────────────────────────────────
type CardVariant = "default" | "elevated" | "outline" | "glow" | "inset";

export function Card({ variant = "default", className, ...rest }: HTMLAttributes<HTMLDivElement> & { variant?: CardVariant }) {
  const v: Record<CardVariant, string> = {
    default: "bg-surface border border-line shadow-card",
    elevated: "bg-surface-2 border border-line shadow-card",
    outline: "border border-line bg-transparent",
    glow: "bg-surface border border-primary/20 shadow-[0_0_0_1px_rgba(83,216,232,0.06),0_30px_80px_-40px_rgba(83,216,232,0.35)]",
    inset: "bg-bg/60 border border-line",
  };
  return <div className={cn("rounded-[var(--radius-lg)]", v[variant], className)} {...rest} />;
}

export function CardHeader({ title, description, action, icon, className }: { title: ReactNode; description?: ReactNode; action?: ReactNode; icon?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-primary">{icon}</div>}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-text">{title}</h3>
          {description && <p className="mt-0.5 text-[13px] leading-relaxed text-text-2">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// ── Badge ───────────────────────────────────────────────────────────────
export type Tone = "neutral" | "primary" | "violet" | "success" | "warning" | "danger";
const toneCls: Record<Tone, string> = {
  neutral: "bg-white/[0.06] text-text-2 border-line",
  primary: "bg-primary/10 text-primary border-primary/25",
  violet: "bg-violet/12 text-[#b3aeff] border-violet/30",
  success: "bg-success/10 text-success border-success/25",
  warning: "bg-warning/10 text-warning border-warning/25",
  danger: "bg-emergency/12 text-[#ff8593] border-emergency/30",
};

export function Badge({ tone = "neutral", className, children, dot }: { tone?: Tone; className?: string; children: ReactNode; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap", toneCls[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

// ── Alert ───────────────────────────────────────────────────────────────
export function Alert({ tone = "primary", title, children, className, icon }: { tone?: Exclude<Tone, "neutral" | "violet">; title?: ReactNode; children?: ReactNode; className?: string; icon?: ReactNode }) {
  const Icon = { primary: Info, success: CheckCircle2, warning: AlertTriangle, danger: OctagonAlert }[tone];
  const c = {
    primary: "border-primary/25 bg-primary/[0.06] text-primary",
    success: "border-success/25 bg-success/[0.06] text-success",
    warning: "border-warning/25 bg-warning/[0.07] text-warning",
    danger: "border-emergency/35 bg-emergency/[0.08] text-[#ff8593]",
  }[tone];
  return (
    <div role={tone === "danger" ? "alert" : "status"} className={cn("flex gap-3 rounded-xl border p-3.5", c, className)}>
      <span className="mt-0.5 shrink-0">{icon ?? <Icon className="size-4" aria-hidden />}</span>
      <div className="min-w-0 text-[13px] leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-text-2">{children}</div>}
      </div>
    </div>
  );
}

// ── Skeleton / spinner ─────────────────────────────────────────────────
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-lg", className)} aria-hidden />;
}

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn("inline-flex items-center gap-2 text-text-2", className)}>
      <span className="size-4 animate-spin rounded-full border-2 border-primary/25 border-t-primary" aria-hidden />
      {label ? <span className="text-sm">{label}</span> : <span className="sr-only">Loading</span>}
    </span>
  );
}

// ── Empty / error states ───────────────────────────────────────────────
export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: ReactNode; description?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("relative flex flex-col items-center justify-center overflow-hidden rounded-[var(--radius-lg)] border border-dashed border-line px-6 py-12 text-center", className)}>
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      {icon && (
        <div className="relative mb-4 flex size-12 items-center justify-center rounded-2xl border border-line bg-surface-2 text-primary shadow-card">{icon}</div>
      )}
      <p className="relative text-[15px] font-semibold text-text">{title}</p>
      {description && <p className="relative mt-1.5 max-w-sm text-[13px] leading-relaxed text-text-2">{description}</p>}
      {action && <div className="relative mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-[var(--radius-lg)] border border-emergency/25 bg-emergency/[0.04] px-6 py-10 text-center">
      <OctagonAlert className="mb-3 size-6 text-emergency" aria-hidden />
      <p className="font-semibold text-text">{title}</p>
      {description && <p className="mt-1 max-w-sm text-[13px] text-text-2">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ── Layout helpers ─────────────────────────────────────────────────────
export function PageHeader({ eyebrow, title, description, actions, className }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <header className={cn("flex flex-col gap-4 md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-[12px] font-medium tracking-[0.14em] text-primary uppercase">{eyebrow}</p>}
        <h1 className="text-[28px] leading-[1.1] font-semibold text-text md:text-[34px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-text-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ children, action, className }: { children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="text-[13px] font-medium tracking-[0.08em] text-text-3 uppercase">{children}</h2>
      {action}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-text-2">{children}</kbd>;
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cn("border-0 border-t border-line", className)} />;
}

// ── Tooltip (CSS only, keyboard accessible) ────────────────────────────
export function Tooltip({ content, children, side = "top" }: { content: ReactNode; children: ReactNode; side?: "top" | "bottom" }) {
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute left-1/2 z-50 w-max max-w-[240px] -translate-x-1/2 rounded-lg border border-line bg-surface-3 px-2.5 py-1.5 text-[12px] text-text opacity-0 shadow-pop transition-opacity duration-150 group-focus-within/tt:opacity-100 group-hover/tt:opacity-100",
          side === "top" ? "bottom-[calc(100%+6px)]" : "top-[calc(100%+6px)]",
        )}
      >
        {content}
      </span>
    </span>
  );
}
