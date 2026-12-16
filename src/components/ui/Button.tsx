"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonShape = "pill" | "rounded";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  shape?: ButtonShape;
  size?: "sm" | "md";
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-charcoal text-ivory hover:bg-charcoal/90",
  secondary: "border border-greige bg-white text-charcoal hover:bg-cream",
  ghost: "text-mocha hover:bg-beige/60 hover:text-charcoal",
  danger: "border border-danger/30 bg-danger/10 text-danger hover:bg-danger hover:text-ivory",
};

const SHAPE_CLASSES: Record<ButtonShape, string> = {
  pill: "rounded-full",
  rounded: "rounded-xl",
};

const SIZE_CLASSES: Record<"sm" | "md", string> = {
  sm: "min-h-[38px] px-3.5 text-xs",
  md: "min-h-[44px] px-5 text-sm",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    shape = "pill",
    size = "md",
    isLoading = false,
    disabled,
    type = "button",
    className = "",
    children,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal focus-visible:ring-offset-2 focus-visible:ring-offset-ivory disabled:cursor-not-allowed disabled:opacity-50 ${SHAPE_CLASSES[shape]} ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});
