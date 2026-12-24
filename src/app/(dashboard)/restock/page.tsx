"use client";

import { useState, type ReactNode } from "react";
import { BellRing, CheckCheck, Clock, Layers, MailCheck, Send } from "lucide-react";
import { formatDateTimeVN } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import type { RestockStatus, RestockSubscriptionItem } from "@/features/aftersales/types";
import {
  useAdminRestockListQuery,
  useAdminRestockSummaryQuery,
  useNotifyRestockSubscriptionMutation,
  useNotifyRestockVariantMutation,
} from "@/features/aftersales/useAftersalesQueries";

const RESTOCK_STATUS_META: Record<RestockStatus, { label: string; tone: BadgeTone }> = {
  WAITING: { label: "Đang chờ", tone: "warning" },
  NOTIFIED: { label: "Đã báo", tone: "success" },
};

type StatusFilter = "ALL" | RestockStatus;

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "WAITING", label: "Đang chờ" },
  { value: "NOTIFIED", label: "Đã báo" },
];

function matchesFilter(item: RestockSubscriptionItem, filter: StatusFilter): boolean {
  if (filter === "ALL") return true;
  return item.status === filter;
}

function formatVariantLabel(item: {
  colorName: string | null;
  size: string | null;
}): string {
  const parts = [item.colorName, item.size].filter(
    (part): part is string => Boolean(part && part.trim()),
  );
  return parts.length > 0 ? parts.join(" / ") : "—";
}

interface KpiCardProps {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  accentColor: string;
}

function KpiCard({ label, value, hint, icon, accentColor }: KpiCardProps) {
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

export default function RestockPage() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [notifyingId, setNotifyingId] = useState<number | null>(null);
  const [notifyingVariantId, setNotifyingVariantId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const listQuery = useAdminRestockListQuery();
  const summaryQuery = useAdminRestockSummaryQuery();
  const notifySubscriptionMutation = useNotifyRestockSubscriptionMutation();
  const notifyVariantMutation = useNotifyRestockVariantMutation();

  const handleNotifySubscription = async (item: RestockSubscriptionItem) => {
    setActionError(null);
    setNotifyingId(item.id);
    try {
      await notifySubscriptionMutation.mutateAsync(item.id);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setNotifyingId(null);
    }
  };

  const handleNotifyVariant = async (variantId: number) => {
    setActionError(null);
    setNotifyingVariantId(variantId);
    try {
      await notifyVariantMutation.mutateAsync(variantId);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setNotifyingVariantId(null);
    }
  };

  const handleRefresh = () => {
    void listQuery.refetch();
    void summaryQuery.refetch();
  };

  const allItems = listQuery.data ?? [];
  const waitingCount = allItems.filter((item) => item.status === "WAITING").length;
  const notifiedCount = allItems.filter((item) => item.status === "NOTIFIED").length;
  const visibleItems = allItems.filter((item) => matchesFilter(item, filter));

  const summaryItems = [...(summaryQuery.data ?? [])]
    .filter((item) => item.waitingCount > 0)
    .sort((left, right) => right.waitingCount - left.waitingCount);

  const isLoading = listQuery.isLoading || summaryQuery.isLoading;
  const isError = listQuery.isError || summaryQuery.isError;
  const isFetching = listQuery.isFetching || summaryQuery.isFetching;
  const dataUpdatedAt = Math.max(listQuery.dataUpdatedAt, summaryQuery.dataUpdatedAt);
  const errorMessage = listQuery.isError
    ? getErrorMessage(listQuery.error)
    : summaryQuery.isError
      ? getErrorMessage(summaryQuery.error)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">
            Chờ hàng về
          </h2>
          <p className="mt-1 text-sm text-mocha">
            Theo dõi danh sách khách chờ báo hàng và thông báo khi sản phẩm có tồn kho trở lại.
          </p>
        </div>
        <RefreshButton
          onRefresh={handleRefresh}
          isFetching={isFetching}
          dataUpdatedAt={dataUpdatedAt}
        />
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

      {isLoading ? <StateView variant="loading" rows={6} title="Đang tải danh sách chờ hàng..." /> : null}

      {!isLoading && isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách chờ hàng"
          message={errorMessage ?? undefined}
          onRetry={handleRefresh}
        />
      ) : null}

      {!isLoading && !isError ? (
        <>
          <section aria-label="Thống kê chờ hàng" className="grid gap-3 sm:grid-cols-3">
            <KpiCard
              label="Đang chờ báo hàng"
              value={waitingCount.toLocaleString("vi-VN")}
              hint="Lượt đăng ký chưa được thông báo"
              icon={<Clock className="h-4 w-4" />}
              accentColor="#C7929B"
            />
            <KpiCard
              label="Số mẫu/size đang chờ"
              value={summaryItems.length.toLocaleString("vi-VN")}
              hint="Biến thể đang có khách chờ hàng"
              icon={<Layers className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Đã thông báo"
              value={notifiedCount.toLocaleString("vi-VN")}
              hint="Lượt đăng ký đã đánh dấu đã báo"
              icon={<MailCheck className="h-4 w-4" />}
              accentColor="#5B7A67"
            />
          </section>

          <section aria-label="Mẫu/size chờ hàng nhiều nhất" className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-charcoal">Nhu cầu cao nhất</h3>
              <p className="mt-0.5 text-xs text-mocha">
                Các mẫu/size có nhiều khách chờ nhất — ưu tiên nhập lại và báo hàng về cả size.
              </p>
            </div>

            {summaryItems.length === 0 ? (
              <StateView
                variant="empty"
                compact
                title="Chưa có nhu cầu chờ hàng"
                message="Khi khách đăng ký chờ sản phẩm hết hàng, các mẫu/size sẽ được tổng hợp tại đây."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-greige bg-cream/80">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Sản phẩm
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Phân loại
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Tồn kho
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Đang chờ
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Hành động
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {summaryItems.map((item) => {
                      const isNotifying = notifyingVariantId === item.variantId;
                      return (
                        <tr
                          key={item.variantId}
                          className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                        >
                          <td className="px-4 py-3">
                            <p className="max-w-[260px] truncate font-medium text-charcoal">
                              {item.productName}
                            </p>
                            <p className="max-w-[260px] truncate text-xs text-mocha tabular-nums-lining">
                              SKU: {item.sku}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-charcoal">{formatVariantLabel(item)}</td>
                          <td className="px-4 py-3 text-right tabular-nums-lining">
                            <span className={item.currentStock > 0 ? "text-success" : "text-mocha"}>
                              {item.currentStock}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Badge tone="warning">{item.waitingCount} khách</Badge>
                          </td>
                          <td className="px-4 py-3">
                            <Button
                              variant="primary"
                              shape="rounded"
                              size="sm"
                              onClick={() => void handleNotifyVariant(item.variantId)}
                              isLoading={isNotifying}
                              disabled={notifyingVariantId !== null && !isNotifying}
                              aria-label={`Báo hàng về cả size cho ${item.productName} ${formatVariantLabel(item)}`}
                            >
                              {!isNotifying ? <Send className="h-4 w-4" aria-hidden="true" /> : null}
                              Báo hàng về cả size
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-label="Danh sách chờ hàng" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Lọc theo trạng thái chờ hàng"
                className="inline-flex items-center gap-1 rounded-full border border-greige bg-white p-1"
              >
                {FILTER_OPTIONS.map((option) => {
                  const active = filter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setFilter(option.value)}
                      className={`min-h-[38px] rounded-full px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal ${
                        active
                          ? "bg-charcoal text-ivory"
                          : "text-mocha hover:bg-beige/60 hover:text-charcoal"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-mocha tabular-nums-lining">
                Hiển thị {visibleItems.length.toLocaleString("vi-VN")} /{" "}
                {allItems.length.toLocaleString("vi-VN")} lượt đăng ký
              </p>
            </div>

            {allItems.length === 0 ? (
              <StateView
                variant="empty"
                title="Chưa có dữ liệu chờ hàng"
                message="Khi khách hàng đăng ký nhận thông báo cho sản phẩm hết hàng, yêu cầu sẽ xuất hiện tại đây."
              />
            ) : visibleItems.length === 0 ? (
              <StateView
                variant="empty"
                title="Không có lượt đăng ký phù hợp"
                message="Thử chọn bộ lọc trạng thái khác để xem thêm lượt đăng ký."
              />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
                <table className="w-full min-w-[1080px] text-left text-sm">
                  <thead className="border-b border-greige bg-cream/80">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Sản phẩm
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Phân loại
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Tồn kho
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Email khách
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Ngày đăng ký
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Trạng thái
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Hành động
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleItems.map((item) => {
                      const statusMeta = RESTOCK_STATUS_META[item.status];
                      const isNotifying = notifyingId === item.id;
                      const isWaiting = item.status === "WAITING";
                      return (
                        <tr
                          key={item.id}
                          className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                        >
                          <td className="px-4 py-3">
                            <p className="max-w-[240px] truncate font-medium text-charcoal">
                              {item.productName}
                            </p>
                            <p className="max-w-[240px] truncate text-xs text-mocha tabular-nums-lining">
                              SKU: {item.sku} · #{item.variantId}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-charcoal">{formatVariantLabel(item)}</td>
                          <td className="px-4 py-3 text-right tabular-nums-lining">
                            <span className={item.currentStock > 0 ? "text-success" : "text-mocha"}>
                              {item.currentStock}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <p className="max-w-[220px] truncate text-charcoal">{item.email}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                            {formatDateTimeVN(item.createdAt)}
                            {item.notifiedAt ? (
                              <span className="block">Báo lúc: {formatDateTimeVN(item.notifiedAt)}</span>
                            ) : null}
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            {isWaiting ? (
                              <Button
                                variant="secondary"
                                shape="rounded"
                                size="sm"
                                onClick={() => void handleNotifySubscription(item)}
                                isLoading={isNotifying}
                                disabled={notifyingId !== null && !isNotifying}
                                aria-label={`Đánh dấu đã báo cho ${item.email}`}
                              >
                                {!isNotifying ? (
                                  <BellRing className="h-4 w-4" aria-hidden="true" />
                                ) : null}
                                Đánh dấu đã báo
                              </Button>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs text-mocha">
                                <CheckCheck className="h-4 w-4 text-success" aria-hidden="true" />
                                Đã thông báo
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
