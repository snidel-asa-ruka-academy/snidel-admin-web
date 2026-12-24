"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "./Button";

interface RefreshButtonProps {
  onRefresh: () => void;
  isFetching?: boolean;
  dataUpdatedAt?: number;
  className?: string;
}

function formatUpdatedTime(timestamp?: number): string | null {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function RefreshButton({
  onRefresh,
  isFetching = false,
  dataUpdatedAt,
  className,
}: RefreshButtonProps) {
  const updatedTime = formatUpdatedTime(dataUpdatedAt);

  return (
    <div className={className ?? "inline-flex items-center gap-2"}>
      {updatedTime ? (
        <span
          className="hidden text-xs text-mocha tabular-nums-lining sm:inline"
          title="Dữ liệu tự động cập nhật mỗi 60 giây khi tab đang mở (không reset cuộn trang hay biểu mẫu)."
        >
          Cập nhật {updatedTime}
        </span>
      ) : null}
      <Button
        variant="secondary"
        shape="rounded"
        size="sm"
        onClick={onRefresh}
        disabled={isFetching}
        aria-label="Làm mới dữ liệu"
        title="Làm mới ngay (tự động cập nhật mỗi 60 giây)"
      >
        <RefreshCw
          className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
          aria-hidden="true"
        />
        <span>{isFetching ? "Đang tải..." : "Làm mới"}</span>
      </Button>
    </div>
  );
}
