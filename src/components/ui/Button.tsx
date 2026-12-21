import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utilities/cn";

type Variant = "primary" | "secondary" | "tertiary" | "concrete" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "anamorphic-btn bg-accent text-on-accent hover:bg-accent-hover border border-accent-hover/40 font-bold tracking-wider shadow-[0_8px_24px_-8px_rgba(224,101,47,0.55)]",
  secondary:
    "glass-metal-subtle text-text-primary border border-border-strong hover:border-accent-secondary hover:text-accent-secondary",
  tertiary:
    "bg-surface-secondary text-titanium border border-border hover:border-accent hover:text-text-primary",
  concrete:
    "bg-[#1B1F1D] text-[#F4F1EA] border border-[#1B1F1D] hover:bg-[#3A403C] dark:bg-[#F4F1EA] dark:text-[#121513] dark:border-[#F4F1EA] dark:hover:bg-[#E0DDD4]",
  ghost:
    "bg-transparent text-accent-secondary hover:bg-surface border border-transparent",
  danger:
    "bg-status-error text-on-error border border-transparent hover:opacity-90",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "px-4 py-2 text-xs font-semibold",
  md: "px-5 py-2.5 text-xs font-semibold tracking-wider uppercase font-mono",
  lg: "px-7 py-3.5 text-xs font-semibold tracking-wider uppercase font-mono",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  external = false,
}: CommonProps & { href: string; external?: boolean }) {
  const classes = cn(
    "inline-flex items-center justify-center gap-2 rounded transition-all duration-200 active:scale-[0.98]",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
