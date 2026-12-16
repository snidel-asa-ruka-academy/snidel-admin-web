"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PageMeta } from "@/types/pagination";
import { Button } from "./Button";

interface PaginationProps {
  meta: PageMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function Pagination({ meta, onPageChange, disabled = false }: PaginationProps) {
  if (meta.totalPages <= 0) {
    return null;
  }
  const currentPage = meta.page + 1;
  const canPrev = meta.page > 0 && !disabled;
  const canNext = meta.hasNext && !disabled;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-greige bg-white px-4 py-3">
      <p className="text-xs text-mocha tabular-nums-lining">
        Trang <span className="font-semibold text-charcoal">{currentPage}</span> / {meta.totalPages} •{" "}
        {meta.totalElements.toLocaleString("vi-VN")} bản ghi
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          shape="rounded"
          size="sm"
          disabled={!canPrev}
          onClick={() => onPageChange(meta.page - 1)}
          aria-label="Trang trước"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Trước
        </Button>
        <Button
          variant="secondary"
          shape="rounded"
          size="sm"
          disabled={!canNext}
          onClick={() => onPageChange(meta.page + 1)}
          aria-label="Trang sau"
        >
          Sau
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
