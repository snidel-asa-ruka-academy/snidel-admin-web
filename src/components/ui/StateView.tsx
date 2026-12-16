"use client";

import { AlertCircle, Inbox, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "./Button";

export type StateViewVariant = "loading" | "empty" | "error" | "forbidden";

interface StateViewProps {
  variant: StateViewVariant;
  title?: string;
  message?: string;
  onRetry?: () => void;
  rows?: number;
  compact?: boolean;
}

export function StateView({ variant, title, message, onRetry, rows = 4, compact = false }: StateViewProps) {
  const padding = compact ? "p-5" : "p-6 sm:p-8";

  if (variant === "loading") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={title ?? "Đang tải dữ liệu"}
        className={`rounded-2xl border border-greige bg-white ${padding}`}
      >
        <span className="sr-only">{title ?? "Đang tải dữ liệu..."}</span>
        <div className="animate-pulse space-y-3">
          <div className="h-4 w-1/3 rounded bg-beige" />
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="h-10 w-full rounded-xl bg-cream" />
          ))}
        </div>
      </div>
    );
  }

  if (variant === "empty") {
    return (
      <div className={`flex flex-col items-center justify-center rounded-2xl border border-greige bg-white text-center ${padding}`}>
        <Inbox className="h-8 w-8 text-mocha/70" aria-hidden="true" />
        <h3 className="mt-3 text-base font-semibold text-charcoal">{title ?? "Chưa có dữ liệu"}</h3>
        {message ? <p className="mt-1 max-w-md text-sm text-mocha">{message}</p> : null}
      </div>
    );
  }

  if (variant === "forbidden") {
    return (
      <div role="alert" className={`flex flex-col items-center justify-center rounded-2xl border border-greige bg-white text-center ${padding}`}>
        <ShieldAlert className="h-8 w-8 text-danger" aria-hidden="true" />
        <h3 className="mt-3 text-base font-semibold text-charcoal">
          {title ?? "Không có quyền truy cập"}
        </h3>
        <p className="mt-1 max-w-md text-sm text-mocha">
          {message ?? "Chức năng này chỉ dành cho Quản trị viên (ADMIN)."}
        </p>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-2xl border border-danger/30 bg-white text-center ${padding}`}
    >
      <AlertCircle className="h-8 w-8 text-danger" aria-hidden="true" />
      <h3 className="mt-3 text-base font-semibold text-charcoal">
        {title ?? "Không lấy được dữ liệu"}
      </h3>
      <p className="mt-1 max-w-lg text-sm text-mocha">
        {message ?? "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại."}
      </p>
      {onRetry ? (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Thử lại
        </Button>
      ) : null}
    </div>
  );
}
