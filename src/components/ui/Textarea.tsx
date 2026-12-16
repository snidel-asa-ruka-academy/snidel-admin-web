"use client";

import { forwardRef, useId, type TextareaHTMLAttributes } from "react";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, error, hint, id, containerClassName = "", className = "", rows = 3, ...rest },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  return (
    <div className={containerClassName}>
      {label ? (
        <label
          htmlFor={textareaId}
          className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-mocha"
        >
          {label}
        </label>
      ) : null}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-charcoal placeholder:text-mocha/60 focus:outline-none disabled:cursor-not-allowed disabled:bg-cream disabled:opacity-70 ${
          error ? "border-danger focus:border-danger" : "border-greige focus:border-charcoal"
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="mt-1 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1 text-xs text-mocha">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
