import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utilities/cn";

type Variant = "signal" | "light" | "primary" | "secondary" | "outline" | "tertiary" | "concrete" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<Variant, string> = {
  signal: "border border-signal bg-signal text-on-signal hover:border-[#ff8442] hover:bg-[#ff8442]",
  light: "border border-on-blueprint text-on-blueprint hover:bg-on-blueprint hover:text-blueprint",
  primary: "border border-primary bg-primary text-on-primary hover:border-secondary hover:bg-secondary",
  secondary: "border border-primary bg-surface text-primary hover:bg-mist-mint",
  outline: "border border-primary text-primary hover:bg-surface",
  tertiary: "border border-border-strong bg-surface text-on-surface-variant hover:bg-surface-container-low",
  concrete: "border border-primary bg-primary text-on-primary hover:bg-secondary",
  ghost: "border border-transparent text-secondary hover:bg-surface-container-low",
  danger: "border border-error bg-error text-on-error hover:opacity-90",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-[36px] px-gutter-md py-1.5",
  md: "min-h-[44px] px-gutter-lg py-gutter-sm",
  lg: "min-h-[44px] px-gutter-xl py-gutter-sm",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className = "") {
  return cn(
    "inline-flex items-center justify-center gap-gutter-sm rounded-sm font-label text-label-lg transition-[color,background-color,border-color,opacity,scale] duration-state-change ease-state-change active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className
  );
}

interface CommonProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: React.ReactNode;
}

export function Button({
  variant,
  size,
  className,
  children,
  ...rest
}: CommonProps & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant,
  size,
  className,
  children,
  external = false,
}: CommonProps & { href: string; external?: boolean }) {
  const classes = buttonClass(variant, size, className);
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
