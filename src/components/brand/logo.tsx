import { cn } from "@/lib/utils/cn";

/** MEDORA mark: a stylised pulse folding into an "M", inside a soft capsule. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
      <defs>
        <linearGradient id="medora-g" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#53D8E8" />
          <stop offset="1" stopColor="#8A83FF" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#101622" stroke="url(#medora-g)" strokeOpacity="0.55" />
      <path d="M7 19.5h3.2l2.2-7.5 3.6 11 3.1-9 1.7 5.5H25" fill="none" stroke="url(#medora-g)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {!compact && (
        <span className="text-[17px] font-semibold tracking-[0.02em] text-text">
          MEDORA<span className="ml-1 text-[11px] font-medium tracking-[0.16em] text-primary align-top">AI</span>
        </span>
      )}
    </span>
  );
}
