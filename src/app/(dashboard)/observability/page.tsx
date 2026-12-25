"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  X,
} from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { formatDateTimeVN } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { useAuthStore } from "@/features/auth/authStore";
import { MfaPanel } from "@/features/observability/MfaPanel";
import {
  fetchObservabilitySummary,
  fetchOutbox,
  retryOutbox,
  type OutboxItem,
  type OutboxStatus,
} from "@/features/observability/observabilityApi";

type OutboxFilter = "ALL" | OutboxStatus;

const OUTBOX_FILTERS: { value: OutboxFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "PENDING" },
  { value: "SENT", label: "SENT" },
  { value: "FAILED", label: "FAILED" },
];

const OUTBOX_STATUS_META: Record<OutboxStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Chờ gửi", tone: "warning" },
  SENT: { label: "Đã gửi", tone: "success" },
  FAILED: { label: "Thất bại", tone: "danger" },
};

function formatPct(value: number): string {
  if (!Number.isFinite(value)) return "0%";
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`;
}

function formatMs(value: number): string {
  if (!Number.isFinite(value)) return "0 ms";
  return `${Math.round(value).toLocaleString("vi-VN")} ms`;
}

function outboxStatusMeta(status: string): { label: string; tone: BadgeTone } {
  if (status === "PENDING" || status === "SENT" || status === "FAILED") {
    return OUTBOX_STATUS_META[status];
  }
  return { label: status, tone: "neutral" };
}

function StatCard({
  label,
  value,
  hint,
  icon,
  accentColor,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  accentColor: string;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-greige bg-white p-4 transition-colors hover:border-charcoal/20 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">{label}</p>
        <span
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${accentColor}1A`, color: accentColor }}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <div>
        <p className="text-2xl font-semibold tracking-tight text-charcoal tabular-nums-lining sm:text-[28px]">
          {value}
        </p>
        <p className="mt-1 text-xs text-mocha">{hint}</p>
      </div>
    </article>
  );
}

export default function ObservabilityPage() {
  const role = useAuthStore((state) => state.profile?.role);
  const isAdmin = role === "ADMIN";
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<OutboxFilter>("ALL");
  const [retryingId, setRetryingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const summaryQuery = useQuery({
    queryKey: ["admin", "observability", "summary"],
    queryFn: fetchObservabilitySummary,
    enabled: isAdmin,
  });

  const outboxQuery = useQuery({
    queryKey: ["admin", "outbox", filter],
    queryFn: () => fetchOutbox(filter === "ALL" ? undefined : filter, 30),
    enabled: isAdmin,
  });

  const retryMutation = useMutation({ mutationFn: retryOutbox });

  const showToast = (message: string) => {
    const id = Date.now();
    setToast({ id, message });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 4000);
  };

  const handleRetry = async (item: OutboxItem) => {
    setActionError(null);
    setRetryingId(item.id);
    try {
      await retryMutation.mutateAsync(item.id);
      await queryClient.invalidateQueries({ queryKey: ["admin", "outbox"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "observability", "summary"] });
      showToast(`Đã đưa thông báo #${item.id} vào hàng đợi gửi lại.`);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setRetryingId(null);
    }
  };

  if (!isAdmin) {
    return (
      <StateView
        variant="forbidden"
        message="Giám sát hệ thống chỉ dành cho Quản trị viên (ADMIN)."
      />
    );
  }

  const summary = summaryQuery.data;
  const outbox = outboxQuery.data;
  const counts = outbox?.counts ?? summary?.outboxCounts;
  const heapPct =
    summary && summary.heapMaxMb > 0
      ? Math.min(100, (summary.heapUsedMb / summary.heapMaxMb) * 100)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">
            Giám sát hệ thống
          </h1>
          <p className="mt-1 text-sm text-mocha">
            Hiệu năng API, tỷ lệ lỗi, hàng đợi thông báo và bảo mật tài khoản quản trị.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton
            onRefresh={() => {
              void summaryQuery.refetch();
              void outboxQuery.refetch();
            }}
            isFetching={summaryQuery.isFetching || outboxQuery.isFetching}
            dataUpdatedAt={Math.max(summaryQuery.dataUpdatedAt, outboxQuery.dataUpdatedAt)}
          />
        </div>
      </div>

      <section aria-labelledby="obs-summary-title" className="space-y-3">
        <h2 id="obs-summary-title" className="text-lg font-semibold text-charcoal">
          Tổng quan vận hành
        </h2>

        {summaryQuery.isLoading ? (
          <StateView variant="loading" rows={4} title="Đang tải chỉ số hệ thống..." />
        ) : null}

        {summaryQuery.isError ? (
          <StateView
            variant="error"
            title="Không lấy được chỉ số hệ thống"
            message={getErrorMessage(summaryQuery.error)}
            onRetry={() => void summaryQuery.refetch()}
          />
        ) : null}

        {summary ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Tổng yêu cầu"
                value={summary.totalRequests.toLocaleString("vi-VN")}
                hint="Kể từ khi máy chủ khởi động"
                icon={<Activity className="h-4 w-4" />}
                accentColor="#1F1B1A"
              />
              <StatCard
                label="Lỗi máy chủ (5xx)"
                value={summary.totalServerErrors.toLocaleString("vi-VN")}
                hint={`Tỷ lệ lỗi ${formatPct(summary.errorRatePct)}`}
                icon={<AlertTriangle className="h-4 w-4" />}
                accentColor="#9F2D37"
              />
              <StatCard
                label="Yêu cầu thanh toán"
                value={summary.checkoutRequests.toLocaleString("vi-VN")}
                hint={`Tỷ lệ lỗi checkout ${formatPct(summary.checkoutErrorRatePct)}`}
                icon={<ShoppingBag className="h-4 w-4" />}
                accentColor="#7A6658"
              />
              <StatCard
                label="Bộ nhớ Heap"
                value={`${summary.heapUsedMb.toLocaleString("vi-VN")} / ${summary.heapMaxMb.toLocaleString("vi-VN")} MB`}
                hint={heapPct !== null ? `Đã dùng ${heapPct.toFixed(1)}%` : "Không xác định"}
                icon={<Cpu className="h-4 w-4" />}
                accentColor="#5B7A67"
              />
            </div>

            {summary.routes.length === 0 ? (
              <StateView
                variant="empty"
                title="Chưa có dữ liệu định tuyến"
                message="Chưa ghi nhận yêu cầu nào kể từ khi máy chủ khởi động."
                compact
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead className="border-b border-greige bg-cream/80">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Nhóm tuyến
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Yêu cầu
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Lỗi 4xx
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Lỗi 5xx
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        p50
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        p95
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        p99
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.routes.map((route) => (
                      <tr
                        key={route.group}
                        className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3 font-medium text-charcoal">{route.group}</td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {route.requests.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {route.clientErrors.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {route.serverErrors.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {formatMs(route.p50Ms)}
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {formatMs(route.p95Ms)}
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {formatMs(route.p99Ms)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </section>

      <section aria-labelledby="outbox-title" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="outbox-title" className="text-lg font-semibold text-charcoal">
              Hàng đợi thông báo (Outbox)
            </h2>
            <p className="mt-0.5 text-xs text-mocha">
              30 bản ghi gần nhất; bấm “Thử lại” để đưa thông báo về trạng thái chờ gửi.
            </p>
          </div>
          {counts ? (
            <div className="flex flex-wrap gap-2">
              <Badge tone="warning">PENDING {counts.PENDING ?? 0}</Badge>
              <Badge tone="success">SENT {counts.SENT ?? 0}</Badge>
              <Badge tone="danger">FAILED {counts.FAILED ?? 0}</Badge>
            </div>
          ) : null}
        </div>

        <div role="group" aria-label="Lọc trạng thái hàng đợi" className="flex flex-wrap gap-2">
          {OUTBOX_FILTERS.map((option) => {
            const active = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                aria-pressed={active}
                className={`min-h-[38px] rounded-full border px-4 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal ${
                  active
                    ? "border-charcoal bg-charcoal text-ivory"
                    : "border-greige bg-white text-charcoal hover:bg-cream"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {actionError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
          >
            <span>{actionError}</span>
            <Button variant="ghost" size="sm" onClick={() => setActionError(null)}>
              Đóng
            </Button>
          </div>
        ) : null}

        {outboxQuery.isLoading ? (
          <StateView variant="loading" rows={5} title="Đang tải hàng đợi thông báo..." />
        ) : null}

        {outboxQuery.isError ? (
          <StateView
            variant="error"
            title="Không lấy được hàng đợi thông báo"
            message={getErrorMessage(outboxQuery.error)}
            onRetry={() => void outboxQuery.refetch()}
          />
        ) : null}

        {outbox && !outboxQuery.isLoading && !outboxQuery.isError ? (
          outbox.items.length === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có thông báo trong hàng đợi"
              message={
                filter === "ALL"
                  ? "Chưa có thông báo nào được xếp hàng gửi."
                  : `Không có bản ghi nào ở trạng thái ${filter}.`
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      # / Sự kiện
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Người nhận / Tiêu đề
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Trạng thái
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Số lần thử
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Thời gian
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {outbox.items.map((item) => {
                    const meta = outboxStatusMeta(item.status);
                    const isRetrying = retryingId === item.id;
                    return (
                      <tr
                        key={item.id}
                        className="border-b border-greige/60 align-top transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-charcoal tabular-nums-lining">#{item.id}</p>
                          <p className="mt-0.5 text-xs uppercase tracking-[0.06em] text-mocha">
                            {item.eventType}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[260px] truncate text-charcoal">
                            {item.recipientEmail || "—"}
                          </p>
                          <p className="mt-0.5 max-w-[260px] truncate text-xs text-mocha">
                            {item.subject}
                          </p>
                          {item.lastError ? (
                            <p className="mt-1 max-w-[260px] truncate text-xs text-danger" title={item.lastError}>
                              {item.lastError}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-charcoal tabular-nums-lining">
                          {item.attempts.toLocaleString("vi-VN")} /{" "}
                          {item.maxAttempts.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                          <span className="block">
                            Tạo {formatDateTimeVN(item.createdAt)}
                          </span>
                          {item.sentAt ? (
                            <span className="mt-0.5 block text-charcoal">
                              Gửi {formatDateTimeVN(item.sentAt)}
                            </span>
                          ) : item.nextAttemptAt ? (
                            <span className="mt-0.5 block">
                              Thử tiếp {formatDateTimeVN(item.nextAttemptAt)}
                            </span>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="secondary"
                            shape="rounded"
                            size="sm"
                            onClick={() => void handleRetry(item)}
                            isLoading={isRetrying}
                            disabled={retryingId !== null && !isRetrying}
                            aria-label={`Thử lại thông báo #${item.id}`}
                          >
                            {isRetrying ? (
                              <RefreshCw className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            )}
                            Thử lại
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : null}
      </section>

      <MfaPanel />

      {toast ? (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex w-[min(360px,calc(100vw-2rem))] items-start justify-between gap-3 rounded-2xl border border-greige bg-ivory p-3.5 shadow-lg"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <p className="text-xs font-medium text-charcoal">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Đóng thông báo"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-mocha transition-colors hover:bg-beige/60 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
