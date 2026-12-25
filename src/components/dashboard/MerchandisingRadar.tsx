"use client";

import Link from "next/link";
import { ArrowUpRight, Clock, Heart, Layers, PackageSearch, Radar, Sparkles, Star } from "lucide-react";
import { getErrorMessage } from "@/lib/formErrors";
import { Badge } from "@/components/ui/Badge";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { SegmentedShareBar } from "@/components/dashboard/DashboardCharts";
import type {
  FitAlertItem,
  FitSkewType,
  RestockPriorityItem,
} from "@/features/insights/types";
import { useMerchandisingInsightsQuery } from "@/features/insights/useInsightsQueries";

const SKEW_META: Record<FitSkewType, { label: string; color: string }> = {
  RUNS_SMALL: { label: "Form nhỏ", color: "#9F2D37" },
  RUNS_LARGE: { label: "Form lớn", color: "#9A6700" },
  TRUE_TO_SIZE: { label: "Đúng form", color: "#5B7A67" },
  WATCH: { label: "Theo dõi", color: "#7A6658" },
};

function getSkewMeta(skewType: FitSkewType): { label: string; color: string } {
  return SKEW_META[skewType] ?? { label: String(skewType), color: "#7A6658" };
}

function isStrongFitAlert(item: FitAlertItem): boolean {
  return item.isStrongAlert ?? (item.totalReviews >= 2 && item.skewPct >= 50);
}

export function MerchandisingRadar() {
  const query = useMerchandisingInsightsQuery();
  const fitAlerts = query.data?.fitAlerts ?? [];
  const restockPriority = query.data?.restockPriority ?? [];
  const strongAlertCount = fitAlerts.filter((item) => item.isStrongAlert).length;
  const totalWaitingRestock = restockPriority.reduce((sum, item) => sum + item.waitingRestockCount, 0);
  const lowStockCount = restockPriority.filter((item) => item.totalStock <= 5).length;

  return (
    <section className="rounded-2xl border border-greige bg-white p-5 transition-all duration-200 hover:border-charcoal/20 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            AI Merchandising Copilot
          </p>
          <h3 className="mt-1 text-lg font-semibold text-charcoal">
            Radar lệch form &amp; ưu tiên nhập hàng
          </h3>
          <p className="mt-0.5 text-xs text-mocha">
            Tổng hợp từ đánh giá khách hàng, nhu cầu chờ hàng và danh sách yêu thích • Tự cập nhật mỗi 60 giây.
          </p>
        </div>
        <RefreshButton
          onRefresh={() => void query.refetch()}
          isFetching={query.isFetching}
          dataUpdatedAt={query.dataUpdatedAt || undefined}
        />
      </div>

      {query.data ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-danger/25 bg-danger/10 px-3 py-1 text-xs font-medium text-danger">
              <Radar className="h-3.5 w-3.5" aria-hidden="true" />
              Cảnh báo form mạnh:
              <strong className="font-semibold tabular-nums-lining">{strongAlertCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/25 bg-warning/10 px-3 py-1 text-xs font-medium text-warning">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Tổng lượt chờ hàng:
              <strong className="font-semibold tabular-nums-lining">{totalWaitingRestock}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-greige bg-beige px-3 py-1 text-xs font-medium text-mocha">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              Mẫu sắp hết (≤ 5):
              <strong className="font-semibold text-charcoal tabular-nums-lining">{lowStockCount}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/products"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-greige bg-white px-3.5 text-xs font-medium text-charcoal transition-colors hover:bg-cream"
            >
              Xem kho sản phẩm
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/restock"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-charcoal px-3.5 text-xs font-medium text-ivory transition-colors hover:bg-charcoal/90"
            >
              Mở hàng đợi báo hàng
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}

      {query.isLoading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <StateView variant="loading" compact rows={4} title="Đang tải cảnh báo lệch form..." />
          <StateView variant="loading" compact rows={4} title="Đang tải ưu tiên nhập hàng..." />
        </div>
      ) : query.isError ? (
        <StateView
          variant="error"
          compact
          title="Không lấy được dữ liệu AI Merchandising"
          message={getErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <FitAlertPanel items={fitAlerts} />
          <RestockPriorityPanel items={restockPriority} />
        </div>
      )}
    </section>
  );
}

function FitAlertPanel({ items }: { items: FitAlertItem[] }) {
  return (
    <article className="flex flex-col rounded-xl border border-greige bg-cream/40 p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal">
            <Radar className="h-4 w-4 text-mocha" aria-hidden="true" />
            Radar lệch form
          </h4>
          <p className="mt-0.5 text-xs text-mocha">
            Sản phẩm có phản hồi form lệch từ đánh giá đã duyệt.
          </p>
        </div>
        <Link
          href="/products"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-mocha transition-colors hover:text-charcoal"
        >
          Quản lý sản phẩm
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {items.length === 0 ? (
        <StateView
          variant="empty"
          compact
          title="Chưa có cảnh báo lệch form"
          message="Chưa có sản phẩm nào phát sinh phản hồi lệch form từ đánh giá khách hàng."
        />
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const strong = isStrongFitAlert(item);
            const meta = getSkewMeta(item.skewType);
            return (
              <li key={item.productId} className="rounded-xl border border-greige bg-white p-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-charcoal">{item.productName}</p>
                    <p className="mt-0.5 text-[11px] text-mocha tabular-nums-lining">
                      {item.totalReviews} đánh giá • {meta.label} {Math.round(item.skewPct)}%
                    </p>
                  </div>
                  <Badge tone={strong ? "danger" : "neutral"}>
                    {strong ? "Cảnh báo lệch form" : "Theo dõi"}
                  </Badge>
                </div>

                <div className="mt-2.5">
                  <SegmentedShareBar percentage={item.skewPct} color={meta.color} />
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium tabular-nums-lining">
                  <span className="rounded-full bg-danger/10 px-2 py-0.5 text-danger">
                    Nhỏ: {item.runsSmallCount}
                  </span>
                  <span className="rounded-full bg-[#5B7A67]/10 px-2 py-0.5 text-[#3F5B4A]">
                    Đúng: {item.trueToSizeCount}
                  </span>
                  <span className="rounded-full bg-warning/10 px-2 py-0.5 text-warning">
                    Lớn: {item.runsLargeCount}
                  </span>
                </div>

                {item.recommendation ? (
                  <p className="mt-2 text-xs leading-relaxed text-mocha">{item.recommendation}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}

function RestockPriorityPanel({ items }: { items: RestockPriorityItem[] }) {
  return (
    <article className="flex flex-col rounded-xl border border-greige bg-cream/40 p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal">
            <PackageSearch className="h-4 w-4 text-mocha" aria-hidden="true" />
            Ưu tiên nhập hàng
          </h4>
          <p className="mt-0.5 text-xs text-mocha">
            Xếp hạng theo nhu cầu chờ hàng và lượt yêu thích của khách.
          </p>
        </div>
        <Link
          href="/restock"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-mocha transition-colors hover:text-charcoal"
        >
          Quản lý nhập hàng
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {items.length === 0 ? (
        <StateView
          variant="empty"
          compact
          title="Chưa có nhu cầu chờ hàng hoặc yêu thích"
          message="Chưa có sản phẩm nào có khách đăng ký chờ hàng hoặc thêm vào yêu thích."
        />
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.productId} className="rounded-xl border border-greige bg-white p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="min-w-0 truncate text-sm font-medium text-charcoal">
                  {item.productName}
                </p>
                <Badge tone="info">
                  <Star className="mr-1 h-3 w-3" aria-hidden="true" />
                  Điểm nhu cầu {item.demandScore}
                </Badge>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-cream px-2 py-1.5">
                  <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-mocha">
                    <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                    Chờ hàng
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-charcoal tabular-nums-lining">
                    {item.waitingRestockCount}
                  </p>
                </div>
                <div className="rounded-lg bg-cream px-2 py-1.5">
                  <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-mocha">
                    <Heart className="h-2.5 w-2.5" aria-hidden="true" />
                    Yêu thích
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-charcoal tabular-nums-lining">
                    {item.wishlistCount}
                  </p>
                </div>
                <div className="rounded-lg bg-cream px-2 py-1.5">
                  <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-mocha">
                    <Layers className="h-2.5 w-2.5" aria-hidden="true" />
                    Tồn kho
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-semibold tabular-nums-lining ${
                      item.totalStock === 0 ? "text-danger" : "text-charcoal"
                    }`}
                  >
                    {item.totalStock}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
