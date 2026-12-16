import { ApiError } from "@/types/problemDetail";

export function getErrorMessage(error: unknown, fallback = "Đã xảy ra lỗi, vui lòng thử lại."): string {
  if (error instanceof ApiError) {
    return error.detail || error.title || fallback;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function getFieldError(error: unknown, field: string): string | undefined {
  if (error instanceof ApiError) {
    const mapped = error.errors?.[field];
    if (mapped) return mapped;
    if (error.field === field) return error.detail;
  }
  return undefined;
}

export function isAccountLockedError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 423 || error.code === "ACCOUNT_LOCKED");
}
