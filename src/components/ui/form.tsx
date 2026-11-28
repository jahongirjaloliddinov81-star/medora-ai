"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

const fieldBase =
  "w-full rounded-xl border border-line bg-bg/70 px-3.5 text-[14px] text-text placeholder:text-text-3 transition-colors hover:border-line-strong focus:border-primary/60 focus:bg-bg focus:outline-none focus-visible:outline-none focus:ring-4 focus:ring-primary/10 disabled:opacity-50 aria-[invalid=true]:border-emergency/60";

export function Field({ label, hint, error, children, htmlFor, optional, optionalLabel = "Optional", className }: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
  htmlFor?: string;
  optional?: boolean;
  optionalLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-2 text-[13px] font-medium text-text">
        <span>{label}</span>
        {optional && <span className="text-[11px] font-normal text-text-3">{optionalLabel}</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[12px] text-[#ff8593]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] leading-relaxed text-text-3">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...rest }, ref) {
  return <input ref={ref} className={cn(fieldBase, "h-11", className)} {...rest} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cn(fieldBase, "min-h-[96px] py-3 leading-relaxed", className)} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className, children, ...rest }, ref) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(fieldBase, "h-11 appearance-none pr-10", className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-text-3" aria-hidden />
    </div>
  );
});

export function SearchInput({ value, onChange, placeholder, label, className, onSubmit }: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label: string;
  className?: string;
  onSubmit?: () => void;
}) {
  return (
    <form
      role="search"
      className={cn("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-3" aria-hidden />
      <input
        type="search"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(fieldBase, "h-11 pr-10 pl-10 [&::-webkit-search-cancel-button]:hidden")}
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear" className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-text-3 hover:text-text">
          <X className="size-4" />
        </button>
      )}
    </form>
  );
}

export function Checkbox({ checked, onChange, label, description, id }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode; id?: string }) {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <label htmlFor={cid} className="group flex cursor-pointer items-start gap-3">
      <span className="relative mt-0.5 inline-flex">
        <input id={cid} type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="flex size-[18px] items-center justify-center rounded-[6px] border border-line-strong bg-bg transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary/60">
          <Check className={cn("size-3 text-primary-ink transition-opacity", checked ? "opacity-100" : "opacity-0")} strokeWidth={3} aria-hidden />
        </span>
      </span>
      <span className="text-[14px] leading-snug text-text">
        {label}
        {description && <span className="mt-0.5 block text-[12px] text-text-3">{description}</span>}
      </span>
    </label>
  );
}

export function Switch({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-[14px] text-text">{label}</span>
        {description && <span className="mt-0.5 block text-[12px] leading-relaxed text-text-3">{description}</span>}
      </label>
      <button
        id={id}
        role="switch"
        type="button"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full border transition-colors", checked ? "border-primary/50 bg-primary/80" : "border-line-strong bg-surface-3")}
      >
        <span className={cn("absolute top-0.5 left-0.5 size-[18px] rounded-full bg-white shadow transition-transform", checked && "translate-x-5")} />
      </button>
    </div>
  );
}

export function Slider({ value, onChange, min = 0, max = 10, step = 1, label, valueLabel, id, tone = "primary" }: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  valueLabel?: string;
  id?: string;
  tone?: "primary" | "intensity";
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const color = tone === "intensity" ? (value >= 8 ? "#FF5266" : value >= 5 ? "#FFBF69" : "#53D8E8") : "#53D8E8";
  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={label}
      aria-valuetext={valueLabel}
      onChange={(e) => onChange(Number(e.target.value))}
      className="medora-range h-2 w-full cursor-pointer appearance-none rounded-full"
      style={{ background: `linear-gradient(to right, ${color} ${pct}%, rgba(255,255,255,0.08) ${pct}%)`, ["--thumb" as string]: color }}
    />
  );
}

export function Segmented<T extends string>({ value, onChange, options, label, size = "md", className }: {
  value: T | undefined;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex flex-wrap gap-1 rounded-xl border border-line bg-bg/60 p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "rounded-[9px] font-medium transition-colors",
              size === "sm" ? "px-2.5 py-1 text-[12px]" : "px-3.5 py-1.5 text-[13px]",
              active ? "bg-surface-3 text-text shadow-[0_0_0_1px_rgba(255,255,255,0.08)]" : "text-text-2 hover:text-text",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ChipToggle({ selected, onClick, children, tone = "primary" }: { selected: boolean; onClick: () => void; children: ReactNode; tone?: "primary" | "danger" }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors",
        selected
          ? tone === "danger"
            ? "border-emergency/40 bg-emergency/12 text-[#ff8593]"
            : "border-primary/40 bg-primary/12 text-primary"
          : "border-line bg-surface/60 text-text-2 hover:border-line-strong hover:text-text",
      )}
    >
      {selected && <Check className="size-3.5" aria-hidden />}
      {children}
    </button>
  );
}
