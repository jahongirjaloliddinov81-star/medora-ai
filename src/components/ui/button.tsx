import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger" | "subtle";
type Size = "sm" | "md" | "lg" | "xl";

const variants: Record<Variant, string> = {
  primary:
    "bg-primary text-primary-ink hover:bg-primary-strong shadow-[0_0_0_1px_rgba(83,216,232,0.4),0_10px_30px_-10px_rgba(83,216,232,0.55)]",
  secondary: "bg-surface-3 text-text hover:bg-[#223047] border border-line",
  ghost: "text-text-2 hover:text-text hover:bg-white/[0.05]",
  outline: "border border-line-strong text-text hover:bg-white/[0.04] hover:border-white/25",
  danger: "bg-emergency text-white hover:bg-[#ff6b7c] shadow-[0_10px_30px_-10px_rgba(255,82,102,0.7)]",
  subtle: "bg-primary/10 text-primary hover:bg-primary/15 border border-primary/20",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-[10px]",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-5 text-[15px] gap-2 rounded-xl",
  xl: "h-14 px-7 text-base gap-2.5 rounded-2xl",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

export function buttonClasses(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(
    "inline-flex select-none items-center justify-center font-medium whitespace-nowrap transition-[background,color,border,box-shadow,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
    variants[variant],
    sizes[size],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, leftIcon, rightIcon, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button ref={ref} type={type} className={buttonClasses(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
});

interface LinkButtonProps {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  external?: boolean;
  "aria-label"?: string;
}

export function LinkButton({ href, variant = "primary", size = "md", className, children, leftIcon, rightIcon, external, ...rest }: LinkButtonProps) {
  const cls = buttonClasses(variant, size, className);
  if (external) {
    return (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer" {...rest}>
        {leftIcon}
        {children}
        {rightIcon}
      </a>
    );
  }
  return (
    <Link href={href} className={cls} {...rest}>
      {leftIcon}
      {children}
      {rightIcon}
    </Link>
  );
}

export const IconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { label: string; size?: "sm" | "md" | "lg"; variant?: "ghost" | "outline" | "solid" }>(
  function IconButton({ label, size = "md", variant = "ghost", className, children, type = "button", ...rest }, ref) {
    const s = { sm: "size-8 rounded-[10px]", md: "size-10 rounded-xl", lg: "size-12 rounded-xl" }[size];
    const v = {
      ghost: "text-text-2 hover:text-text hover:bg-white/[0.06]",
      outline: "border border-line text-text-2 hover:text-text hover:border-line-strong hover:bg-white/[0.03]",
      solid: "bg-surface-3 text-text hover:bg-[#223047] border border-line",
    }[variant];
    return (
      <button ref={ref} type={type} aria-label={label} title={label} className={cn("inline-flex items-center justify-center transition-colors disabled:opacity-40", s, v, className)} {...rest}>
        {children}
      </button>
    );
  },
);
