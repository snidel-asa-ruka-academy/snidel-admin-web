"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Receipt, ShoppingBag, Wallet } from "lucide-react";
import { formatVnd } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { useStatsOverviewQuery } from "@/features/stats/useStatsQueries";

type RangeMode = "7d" | "30d" | "all" | "custom";

interface RangeParams {
  from?: string;
  to?: string;
  enabled: boolean;
}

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

function KpiCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-greige bg-white p-5 shadow-[0_1px_2px_rgba(31,27,26,0.04)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-mocha">{label}</p>
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-cream text-mocha">
          {icon}
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-charcoal tabular-nums-lining">
        {value}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const [mode, setMode] = useState<RangeMode>("7d");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const range = useMemo(() => buildRange(mode, customFrom, customTo), [mode, customFrom, customTo]);
  const { data, isLoading, isFetching, isError, error, refetch, dataUpdatedAt } =
    useStatsOverviewQuery(range.from, range.to, range.enabled);

  const rangeButtons: { value: RangeMode; label: string }[] = [
    { value: "7d", label: "7 ngày" },
    { value: "30d", label: "30 ngày" },
    { value: "all", label: "Tất cả" },
    { value: "custom", label: "Chọn khoảng ngày" },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-2xl border border-greige bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-charcoal">Bộ lọc thời gian</h2>
            <p className="mt-1 text-xs text-mocha">
              Khoảng thời gian được tính từ thời điểm hiện tại theo giờ Việt Nam và gửi lên máy chủ dưới dạng UTC.
            </p>
          </div>
          <RefreshButton
            onRefresh={() => void refetch()}
            isFetching={isFetching}
            dataUpdatedAt={dataUpdatedAt}
          />
        </div>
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
        {mode === "custom" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Từ ngày"
              type="date"
              value={customFrom}
              onChange={(event) => setCustomFrom(event.target.value)}
              className="tabular-nums-lining"
            />
            <Input
              label="Đến ngày"
              type="date"
              value={customTo}
              onChange={(event) => setCustomTo(event.target.value)}
              className="tabular-nums-lining"
            />
            {!range.enabled ? (
              <p className="text-xs text-danger sm:col-span-2">
                Vui lòng chọn đủ Từ ngày và Đến ngày, với Từ ngày không lớn hơn Đến ngày.
              </p>
            ) : null}
          </div>
        ) : null}
      </section>

      {isLoading ? <StateView variant="loading" rows={5} title="Đang tải số liệu tổng quan..." /> : null}

      {isError ? (
        <StateView
          variant="error"
          title="Không lấy được số liệu tổng quan"
          message={getErrorMessage(error)}
          onRetry={() => void refetch()}
        />
      ) : null}

      {range.enabled && !isLoading && !isError && data ? (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Tổng doanh thu"
              value={formatVnd(data.totalRevenue)}
              icon={<Wallet className="h-4 w-4" aria-hidden="true" />}
            />
            <KpiCard
              label="Tổng số đơn hàng"
              value={data.totalOrders.toLocaleString("vi-VN")}
              icon={<Receipt className="h-4 w-4" aria-hidden="true" />}
            />
            <KpiCard
              label="Đơn chờ xác nhận"
              value={data.pendingOrders.toLocaleString("vi-VN")}
              icon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
            />
            <KpiCard
              label="Đơn hoàn tất"
              value={data.completedOrders.toLocaleString("vi-VN")}
              icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            />
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-charcoal">Top sản phẩm bán chạy</h2>
            {data.topProducts.length === 0 ? (
              <StateView variant="empty" message="Chưa có dữ liệu bán hàng trong khoảng thời gian đã chọn." />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-greige bg-cream/80">
                    <tr>
                      <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                        #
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
                    </tr>
                  </thead>
                  <tbody>
                    {data.topProducts.map((item, index) => (
                      <tr
                        key={item.productId}
                        className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3 text-mocha tabular-nums-lining">{index + 1}</td>
                        <td className="px-4 py-3 font-medium text-charcoal">{item.productName}</td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {item.unitsSold.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {formatVnd(item.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}

      {!range.enabled ? (
        <StateView variant="empty" title="Chưa đủ điều kiện lọc" message="Chọn đầy đủ khoảng ngày để xem số liệu tổng quan." />
      ) : null}
    </div>
  );
}
