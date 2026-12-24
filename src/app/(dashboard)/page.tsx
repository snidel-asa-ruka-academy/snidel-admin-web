"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Receipt, TrendingUp, Wallet } from "lucide-react";
import { formatVnd } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import type { OrderSummary } from "@/types/api";
import {
  AreaLineChart,
  SegmentedMeter,
  SegmentedShareBar,
  SparkBarChart,
  type ChartPoint,
} from "@/components/dashboard/DashboardCharts";
import { MerchandisingRadar } from "@/components/dashboard/MerchandisingRadar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { useAdminOrdersQuery } from "@/features/orders/useOrderQueries";
import { useStatsOverviewQuery } from "@/features/stats/useStatsQueries";

type RangeMode = "7d" | "30d" | "all" | "custom";

interface RangeParams {
  from?: string;
  to?: string;
  enabled: boolean;
}

const vnDayKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const vnDayLabelFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
});

const EXCLUDED_REVENUE_STATUSES = new Set(["CANCELLED", "REJECTED", "DELIVERY_FAILED"]);

function buildRange(mode: RangeMode, customFrom: string, customTo: string): RangeParams {
  if (mode === "all") {
    return { enabled: true };
  }
  if (mode === "custom") {
    if (!customFrom || !customTo || customFrom > customTo) {
      return { enabled: false };
    }
    const fromDate = new Date(`${customFrom}T00:00:00`);
    const toDate = new Date(`${customTo}T23:59:59.999`);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
      return { enabled: false };
    }
    return { from: fromDate.toISOString(), to: toDate.toISOString(), enabled: true };
  }
  const toDate = new Date();
  const days = mode === "7d" ? 7 : 30;
  const fromDate = new Date(toDate.getTime() - days * 24 * 60 * 60 * 1000);
  return { from: fromDate.toISOString(), to: toDate.toISOString(), enabled: true };
}

function formatCompactVnd(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return `${Math.round(value)}`;
}

function isRevenueOrder(order: OrderSummary): boolean {
  if (EXCLUDED_REVENUE_STATUSES.has(order.status)) return false;
  return order.status === "COMPLETED" || order.paymentStatus === "PAID";
}

function buildDailySeries(
  orders: OrderSummary[],
  mode: RangeMode,
  from?: string,
  to?: string,
): { revenueSeries: ChartPoint[]; orderSeries: ChartPoint[]; filtered: OrderSummary[] } {
  const fromMs = from ? new Date(from).getTime() : null;
  const toMs = to ? new Date(to).getTime() : null;

  const filtered = orders.filter((order) => {
    const ms = new Date(order.createdAt).getTime();
    if (Number.isNaN(ms)) return false;
    if (fromMs !== null && ms < fromMs) return false;
    if (toMs !== null && ms > toMs) return false;
    return true;
  });

  const bucketMap = new Map<
    string,
    { label: string; revenue: number; totalOrders: number; paidOrders: number }
  >();

  if (mode === "7d" || mode === "30d") {
    const count = mode === "7d" ? 7 : 30;
    const end = toMs !== null ? new Date(toMs) : new Date();
    for (let i = count - 1; i >= 0; i -= 1) {
      const date = new Date(end.getTime() - i * 24 * 60 * 60 * 1000);
      const key = vnDayKeyFormatter.format(date);
      bucketMap.set(key, {
        label: vnDayLabelFormatter.format(date),
        revenue: 0,
        totalOrders: 0,
        paidOrders: 0,
      });
    }
  } else if (mode === "custom" && fromMs !== null && toMs !== null) {
    const startDay = new Date(fromMs);
    const endDay = new Date(toMs);
    const spanDays = Math.min(90, Math.max(1, Math.ceil((toMs - fromMs) / 86_400_000) + 1));
    for (let i = 0; i < spanDays; i += 1) {
      const date = new Date(startDay.getTime() + i * 86_400_000);
      if (date.getTime() > endDay.getTime() + 86_400_000) break;
      const key = vnDayKeyFormatter.format(date);
      if (!bucketMap.has(key)) {
        bucketMap.set(key, {
          label: vnDayLabelFormatter.format(date),
          revenue: 0,
          totalOrders: 0,
          paidOrders: 0,
        });
      }
    }
  }

  for (const order of filtered) {
    const date = new Date(order.createdAt);
    const key = vnDayKeyFormatter.format(date);
    const existing = bucketMap.get(key) ?? {
      label: vnDayLabelFormatter.format(date),
      revenue: 0,
      totalOrders: 0,
      paidOrders: 0,
    };
    existing.totalOrders += 1;
    if (isRevenueOrder(order)) {
      existing.revenue += order.totalAmount;
      existing.paidOrders += 1;
    }
    bucketMap.set(key, existing);
  }

  const sortedEntries = Array.from(bucketMap.entries()).sort(([a], [b]) => a.localeCompare(b));
  const revenueSeries: ChartPoint[] = sortedEntries.map(([key, item]) => ({
    key,
    label: item.label,
    value: item.revenue,
  }));
  const orderSeries: ChartPoint[] = sortedEntries.map(([key, item]) => ({
    key,
    label: item.label,
    value: item.totalOrders,
    secondaryValue: item.paidOrders,
  }));

  return { revenueSeries, orderSeries, filtered };
}

export default function DashboardPage() {
  const [mode, setMode] = useState<RangeMode>("7d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const range = useMemo(() => buildRange(mode, customFrom, customTo), [mode, customFrom, customTo]);
  const statsQuery = useStatsOverviewQuery(range.from, range.to, range.enabled);
  const ordersQuery = useAdminOrdersQuery({ page: 0, size: 100 }, range.enabled);

  const rangeButtons: { value: RangeMode; label: string }[] = [
    { value: "7d", label: "7 ngày" },
    { value: "30d", label: "30 ngày" },
    { value: "all", label: "Tất cả" },
    { value: "custom", label: "Khoảng ngày" },
  ];

  const { revenueSeries, orderSeries, filtered } = useMemo(
    () => buildDailySeries(ordersQuery.data?.items ?? [], mode, range.from, range.to),
    [ordersQuery.data?.items, mode, range.from, range.to],
  );

  const metrics = useMemo(() => {
    const total = filtered.length;
    const paidCount = filtered.filter((o) => isRevenueOrder(o)).length;
    const activeFulfillment = filtered.filter(
      (o) => o.status === "CONFIRMED" || o.status === "SHIPPING" || o.status === "COMPLETED",
    ).length;
    const cancelledCount = filtered.filter((o) => EXCLUDED_REVENUE_STATUSES.has(o.status)).length;
    const refundedCount = filtered.filter(
      (o) => o.paymentStatus === "REFUNDED" || o.paymentStatus === "PARTIALLY_REFUNDED",
    ).length;

    return {
      total,
      paidCount,
      paidPct: total > 0 ? (paidCount / total) * 100 : 0,
      activeFulfillment,
      fulfillmentPct: total > 0 ? (activeFulfillment / total) * 100 : 0,
      cancelledCount,
      cancelledPct: total > 0 ? (cancelledCount / total) * 100 : 0,
      refundedCount,
    };
  }, [filtered]);

  const data = statsQuery.data;
  const isInitialLoading = statsQuery.isLoading;
  const isFetchingAny = statsQuery.isFetching || ordersQuery.isFetching;
  const lastUpdated = Math.max(statsQuery.dataUpdatedAt || 0, ordersQuery.dataUpdatedAt || 0);

  const topRevenueTotal = useMemo(() => {
    if (!data?.topProducts.length) return 1;
    return Math.max(
      1,
      data.topProducts.reduce((sum, item) => sum + item.revenue, 0),
    );
  }, [data?.topProducts]);

  const handleRefreshAll = () => {
    void statsQuery.refetch();
    void ordersQuery.refetch();
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-2xl border border-greige bg-white p-5 transition-colors hover:border-charcoal/20 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-semibold tracking-tight text-charcoal">Tổng quan</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#5B7A67]/25 bg-[#5B7A67]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#3F5B4A]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#5B7A67]" aria-hidden="true" />
                Live · 60s
              </span>
            </div>
            <p className="mt-1 text-xs text-mocha">
              Doanh thu tính cả đơn đã thanh toán (SePay) và đơn hoàn tất chưa bị hủy • Múi giờ Việt Nam.
            </p>
          </div>

          <RefreshButton
            onRefresh={handleRefreshAll}
            isFetching={isFetchingAny}
            dataUpdatedAt={lastUpdated || undefined}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-greige/70 pt-4">
          <div className="flex flex-wrap gap-2">
            {rangeButtons.map((option) => (
              <Button
                key={option.value}
                variant={mode === option.value ? "primary" : "secondary"}
                shape="rounded"
                size="sm"
                onClick={() => setMode(option.value)}
              >
                {option.label}
              </Button>
            ))}
          </div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1 text-xs font-medium text-mocha transition-colors hover:text-charcoal"
          >
            Xem danh sách đơn hàng
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {mode === "custom" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Từ ngày"
              type="date"
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
            />
            <Input
              label="Đến ngày"
              type="date"
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
              error={
                customFrom && customTo && customFrom > customTo
                  ? "Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc."
                  : undefined
              }
            />
          </div>
        ) : null}
      </section>

      {!range.enabled ? (
        <StateView
          variant="empty"
          title="Chưa đủ khoảng thời gian"
          message="Vui lòng chọn ngày bắt đầu và ngày kết thúc hợp lệ để xem thống kê."
        />
      ) : null}

      {range.enabled && isInitialLoading ? (
        <StateView variant="loading" rows={6} title="Đang tải thống kê..." />
      ) : null}

      {range.enabled && statsQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được dữ liệu thống kê"
          message={getErrorMessage(statsQuery.error)}
          onRetry={handleRefreshAll}
        />
      ) : null}

      {range.enabled && !isInitialLoading && !statsQuery.isError && data ? (
        <>
          {/* Hero KPI Cards with Command-Code-style Spark Bars */}
          <section className="grid gap-4 lg:grid-cols-2">
            <article className="group flex flex-col justify-between gap-5 rounded-2xl border border-greige bg-white p-5 transition-all duration-200 hover:border-charcoal/25 hover:shadow-[0_6px_20px_rgba(31,27,26,0.06)] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                    <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                    Tổng doanh thu
                  </p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-charcoal tabular-nums-lining sm:text-[34px]">
                    {formatVnd(data.totalRevenue)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#5B7A67]/10 px-2.5 py-1 text-[11px] font-medium text-[#3F5B4A] tabular-nums-lining">
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />
                  {metrics.paidCount} đơn ghi nhận
                </span>
              </div>

              <SparkBarChart
                data={revenueSeries}
                barColor="#5B7A67"
                formatValue={(value) => formatVnd(value)}
                ariaLabel="Biểu đồ doanh thu theo ngày"
              />
            </article>

            <article className="group flex flex-col justify-between gap-5 rounded-2xl border border-greige bg-white p-5 transition-all duration-200 hover:border-charcoal/25 hover:shadow-[0_6px_20px_rgba(31,27,26,0.06)] sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                    <Receipt className="h-3.5 w-3.5" aria-hidden="true" />
                    Tổng số đơn hàng
                  </p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-charcoal tabular-nums-lining sm:text-[34px]">
                    {data.totalOrders.toLocaleString("vi-VN")}
                  </p>
                </div>
                <div className="flex flex-wrap justify-end gap-1.5 text-[11px] font-medium tabular-nums-lining">
                  <span className="rounded-full bg-cream px-2.5 py-1 text-mocha">
                    Chờ duyệt: {data.pendingOrders}
                  </span>
                  <span className="rounded-full bg-charcoal/5 px-2.5 py-1 text-charcoal">
                    Hoàn tất: {data.completedOrders}
                  </span>
                </div>
              </div>

              <SparkBarChart
                data={orderSeries}
                barColor="#1F1B1A"
                formatValue={(value) => `${value} đơn`}
                ariaLabel="Biểu đồ số lượng đơn hàng theo ngày"
              />
            </article>
          </section>

          {/* Segmented Operation Meters (Command Code Limits style) */}
          <section className="rounded-2xl border border-greige bg-white p-5 transition-all duration-200 hover:border-charcoal/20 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                Chỉ số vận hành đơn hàng
              </h3>
              <span className="text-xs text-mocha tabular-nums-lining">
                Phân tích từ {metrics.total} đơn trong kỳ
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <SegmentedMeter
                label="Tỷ lệ thanh toán"
                percentage={metrics.paidPct}
                countLabel={`${metrics.paidCount} / ${metrics.total} đơn`}
                detailLabel="Đã ghi nhận doanh thu"
                color="#5B7A67"
              />
              <SegmentedMeter
                label="Đã xác nhận / giao"
                percentage={metrics.fulfillmentPct}
                countLabel={`${metrics.activeFulfillment} / ${metrics.total} đơn`}
                detailLabel="Đang xử lý & hoàn tất"
                color="#1F1B1A"
              />
              <SegmentedMeter
                label="Hủy / từ chối"
                percentage={metrics.cancelledPct}
                countLabel={`${metrics.cancelledCount} / ${metrics.total} đơn`}
                detailLabel={metrics.refundedCount > 0 ? `${metrics.refundedCount} đơn có hoàn tiền` : "Không phát sinh hoàn"}
                color="#C7929B"
              />
            </div>
          </section>

          {/* Observability Charts (Vercel style with crosshair hover) */}
          <section className="grid gap-4 lg:grid-cols-2">
            <article className="rounded-2xl border border-greige bg-white p-5 transition-all duration-200 hover:border-charcoal/25 hover:shadow-[0_6px_20px_rgba(31,27,26,0.06)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-charcoal">Xu hướng doanh thu</h3>
                  <p className="mt-0.5 text-xs text-mocha">Di chuột lên biểu đồ để xem chi tiết từng ngày</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-mocha tabular-nums-lining">
                  <span className="h-2 w-2 rounded-full bg-[#5B7A67]" aria-hidden="true" />
                  {formatVnd(data.totalRevenue)}
                </span>
              </div>

              <AreaLineChart
                data={revenueSeries}
                strokeColor="#5B7A67"
                primaryLabel="Doanh thu"
                gradientId="snidelRevenueGrad"
                formatValue={(value) => formatVnd(value)}
                formatAxisValue={(value) => `${formatCompactVnd(value)} ₫`}
                ariaLabel="Biểu đồ xu hướng doanh thu theo ngày"
              />
            </article>

            <article className="rounded-2xl border border-greige bg-white p-5 transition-all duration-200 hover:border-charcoal/25 hover:shadow-[0_6px_20px_rgba(31,27,26,0.06)] sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-charcoal">Lưu lượng đơn hàng</h3>
                  <p className="mt-0.5 text-xs text-mocha">So sánh tổng đơn tạo mới và đơn đã thanh toán</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-mocha tabular-nums-lining">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#1F1B1A]" aria-hidden="true" />
                    Tổng ({metrics.total})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#C7929B]" aria-hidden="true" />
                    PAID ({metrics.paidCount})
                  </span>
                </div>
              </div>

              <AreaLineChart
                data={orderSeries}
                strokeColor="#1F1B1A"
                secondaryStrokeColor="#C7929B"
                primaryLabel="Tổng đơn"
                secondaryLabel="Đã thanh toán"
                gradientId="snidelOrdersGrad"
                formatValue={(value) => `${value} đơn`}
                formatAxisValue={(value) => `${value} đơn`}
                ariaLabel="Biểu đồ lưu lượng đơn hàng theo ngày"
              />
            </article>
          </section>

          {/* Breakdown Table (Command Code Usage Breakdown style) */}
          <section className="rounded-2xl border border-greige bg-white p-5 transition-all duration-200 hover:border-charcoal/20 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-semibold text-charcoal">Top sản phẩm bán chạy</h3>
                <p className="mt-0.5 text-xs text-mocha">Tỷ trọng doanh thu trong các đơn đã thanh toán / hoàn tất</p>
              </div>
              <Link
                href="/products"
                className="inline-flex items-center gap-1 text-xs font-medium text-mocha transition-colors hover:text-charcoal"
              >
                Quản lý sản phẩm
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            {data.topProducts.length === 0 ? (
              <StateView
                variant="empty"
                compact
                title="Chưa có dữ liệu"
                message="Chưa có sản phẩm bán ra trong khoảng thời gian đã chọn."
              />
            ) : (
              <div className="overflow-x-auto rounded-xl border border-greige">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="border-b border-greige bg-cream/80">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Hạng
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Sản phẩm
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Số lượng bán
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Doanh thu
                      </th>
                      <th className="w-[220px] px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        Tỷ trọng doanh thu
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topProducts.map((product, index) => {
                      const sharePct = (product.revenue / topRevenueTotal) * 100;
                      const barColor =
                        index === 0 ? "#5B7A67" : index === 1 ? "#1F1B1A" : "#C7929B";
                      return (
                        <tr
                          key={product.productId}
                          className="border-b border-greige/60 transition-colors duration-150 last:border-b-0 hover:bg-cream/60"
                        >
                          <td className="px-4 py-3 font-medium text-mocha tabular-nums-lining">
                            #{index + 1}
                          </td>
                          <td className="px-4 py-3 font-medium text-charcoal">
                            {product.productName}
                          </td>
                          <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                            {product.unitsSold.toLocaleString("vi-VN")}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-charcoal tabular-nums-lining">
                            {formatVnd(product.revenue)}
                          </td>
                          <td className="px-4 py-3">
                            <SegmentedShareBar percentage={sharePct} color={barColor} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* AI Merchandising Copilot: Fit Radar & Restock Priority */}
          <MerchandisingRadar />
        </>
      ) : null}
    </div>
  );
}
