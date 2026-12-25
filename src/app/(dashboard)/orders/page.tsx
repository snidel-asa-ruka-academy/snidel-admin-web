"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, RotateCcw } from "lucide-react";
import { getApiBaseUrl } from "@/lib/apiClient";
import { getStaffAccessToken } from "@/lib/staffSession";
import {
  formatDateTimeVN,
  formatVnd,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import {
  orderStatusTone,
  orderTypeTone,
  paymentMethodTone,
  paymentStatusTone,
} from "@/lib/statusTone";
import type { OrderStatus, OrderSummary, PaymentStatus } from "@/types/api";
import type { PageMeta } from "@/types/pagination";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { Select } from "@/components/ui/Select";
import { StateView } from "@/components/ui/StateView";
import {
  useAdminOrdersQuery,
  useRefundQueueQuery,
} from "@/features/orders/useOrderQueries";

const PAGE_SIZE = 20;

const ORDER_STATUS_VALUES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "SHIPPING",
  "COMPLETED",
  "CANCELLED",
  "REJECTED",
  "DELIVERY_FAILED",
];

const PAYMENT_STATUS_VALUES: PaymentStatus[] = [
  "UNPAID",
  "PARTIALLY_PAID",
  "PAID",
  "FAILED",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
];

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "Tất cả trạng thái đơn" },
  ...ORDER_STATUS_VALUES.map((value) => ({ value, label: ORDER_STATUS_LABELS[value] })),
];

const PAYMENT_FILTER_OPTIONS = [
  { value: "", label: "Tất cả trạng thái thanh toán" },
  ...PAYMENT_STATUS_VALUES.map((value) => ({ value, label: PAYMENT_STATUS_LABELS[value] })),
];

type QuickTab = "all" | "refund";

function OrderTable({ items }: { items: OrderSummary[] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="border-b border-greige bg-cream/80">
          <tr>
            <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Mã đơn</th>
            <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Trạng thái đơn</th>
            <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Phương thức</th>
            <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Thanh toán</th>
            <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Tổng tiền</th>
            <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Số SP</th>
            <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Ngày tạo</th>
            <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Hành động</th>
          </tr>
        </thead>
        <tbody>
          {items.map((order) => (
            <tr
              key={order.orderCode}
              className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
            >
              <td className="px-4 py-3">
                <p className="font-medium text-charcoal tabular-nums-lining">{order.orderCode}</p>
                {order.orderType && order.orderType !== "STANDARD" ? (
                  <Badge tone={orderTypeTone(order.orderType)} className="mt-1">
                    {ORDER_TYPE_LABELS[order.orderType]}
                  </Badge>
                ) : null}
              </td>
              <td className="px-4 py-3">
                <Badge tone={orderStatusTone(order.status)}>{ORDER_STATUS_LABELS[order.status]}</Badge>
              </td>
              <td className="px-4 py-3">
                <Badge tone={paymentMethodTone(order.paymentMethod)}>
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <Badge tone={paymentStatusTone(order.paymentStatus)}>
                  {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                </Badge>
              </td>
              <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                {formatVnd(order.totalAmount)}
              </td>
              <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">{order.itemCount}</td>
              <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                {formatDateTimeVN(order.createdAt)}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={`/orders/${encodeURIComponent(order.orderCode)}`}
                  aria-label={`Xem chi tiết đơn ${order.orderCode}`}
                  className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-xl border border-greige bg-white px-3.5 text-xs font-medium text-charcoal transition-colors hover:bg-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                >
                  Xem chi tiết
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function OrdersPage() {
  const [quickTab, setQuickTab] = useState<QuickTab>("all");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [paymentFilter, setPaymentFilter] = useState<string>("");
  const [page, setPage] = useState(0);
  const [refundPage, setRefundPage] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const ordersQuery = useAdminOrdersQuery(
    {
      status: statusFilter ? (statusFilter as OrderStatus) : undefined,
      paymentStatus: paymentFilter ? (paymentFilter as PaymentStatus) : undefined,
      page,
      size: PAGE_SIZE,
    },
    quickTab === "all",
  );
  const refundQuery = useRefundQueueQuery(quickTab === "refund");

  const switchTab = (nextTab: QuickTab) => {
    setQuickTab(nextTab);
    setPage(0);
    setRefundPage(0);
  };

  const handleExportCsv = async () => {
    setExportError(null);
    setIsExporting(true);
    try {
      const url = new URL(`${getApiBaseUrl()}/api/v1/admin/orders/export`);
      if (statusFilter) url.searchParams.set("status", statusFilter);
      if (paymentFilter) url.searchParams.set("paymentStatus", paymentFilter);

      const headers = new Headers({ Accept: "text/csv" });
      const accessToken = getStaffAccessToken();
      if (accessToken) {
        headers.set("Authorization", `Bearer ${accessToken}`);
      }

      const response = await fetch(url.toString(), { headers });
      if (!response.ok) {
        let message = `Xuất CSV thất bại (HTTP ${response.status}).`;
        try {
          const problem = (await response.json()) as { detail?: string; title?: string };
          message = problem.detail || problem.title || message;
        } catch {
          // Giữ thông báo mặc định khi máy chủ không trả về JSON.
        }
        throw new Error(message);
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "snidel-orders.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (error) {
      setExportError(
        getErrorMessage(error, "Không thể xuất CSV đơn hàng. Vui lòng thử lại."),
      );
    } finally {
      setIsExporting(false);
    }
  };

  const refundItems = refundQuery.data ?? [];
  const refundTotal = refundItems.length;
  const refundTotalPages = Math.max(1, Math.ceil(refundTotal / PAGE_SIZE));
  const safeRefundPage = Math.min(refundPage, refundTotalPages - 1);
  const pagedRefundItems = refundItems.slice(
    safeRefundPage * PAGE_SIZE,
    safeRefundPage * PAGE_SIZE + PAGE_SIZE,
  );
  const refundMeta: PageMeta = {
    page: safeRefundPage,
    size: PAGE_SIZE,
    totalElements: refundTotal,
    totalPages: refundTotal > 0 ? refundTotalPages : 0,
    hasNext: safeRefundPage + 1 < refundTotalPages,
  };

  const ordersData = ordersQuery.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">Đơn hàng</h2>
          <p className="mt-1 text-sm text-mocha">
            Theo dõi và xử lý đơn hàng COD, SePay; cập nhật trạng thái, vận đơn và hoàn tiền.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            shape="rounded"
            size="sm"
            onClick={() => void handleExportCsv()}
            isLoading={isExporting}
            aria-label="Xuất danh sách đơn hàng ra CSV"
            title="Xuất CSV theo bộ lọc trạng thái hiện tại"
          >
            {!isExporting ? <Download className="h-4 w-4" aria-hidden="true" /> : null}
            <span>{isExporting ? "Đang xuất..." : "Xuất CSV"}</span>
          </Button>
          <RefreshButton
            onRefresh={() => void (quickTab === "all" ? ordersQuery.refetch() : refundQuery.refetch())}
            isFetching={quickTab === "all" ? ordersQuery.isFetching : refundQuery.isFetching}
            dataUpdatedAt={quickTab === "all" ? ordersQuery.dataUpdatedAt : refundQuery.dataUpdatedAt}
          />
        </div>
      </div>

      {exportError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <span>{exportError}</span>
          <Button variant="ghost" size="sm" onClick={() => setExportError(null)}>
            Đóng
          </Button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={quickTab === "all" ? "primary" : "secondary"}
          shape="rounded"
          size="sm"
          onClick={() => switchTab("all")}
        >
          Tất cả đơn
        </Button>
        <Button
          variant={quickTab === "refund" ? "primary" : "secondary"}
          shape="rounded"
          size="sm"
          onClick={() => switchTab("refund")}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Hàng đợi hoàn tiền
        </Button>
      </div>

      {quickTab === "all" ? (
        <div className="grid gap-3 rounded-2xl border border-greige bg-white p-4 sm:grid-cols-2 sm:p-5">
          <Select
            label="Lọc theo trạng thái đơn"
            value={statusFilter}
            options={STATUS_FILTER_OPTIONS}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(0);
            }}
          />
          <Select
            label="Lọc theo trạng thái thanh toán"
            value={paymentFilter}
            options={PAYMENT_FILTER_OPTIONS}
            onChange={(event) => {
              setPaymentFilter(event.target.value);
              setPage(0);
            }}
          />
        </div>
      ) : (
        <div className="rounded-2xl border border-greige bg-beige/40 px-4 py-3 text-sm text-mocha">
          Hiển thị các đơn đã hủy, bị từ chối hoặc giao thất bại nhưng đã thanh toán / hoàn tiền một phần để đối soát hoàn tiền.
        </div>
      )}

      {quickTab === "all" ? (
        ordersQuery.isLoading ? (
          <StateView variant="loading" rows={6} title="Đang tải danh sách đơn hàng..." />
        ) : ordersQuery.isError ? (
          <StateView
            variant="error"
            title="Không lấy được danh sách đơn hàng"
            message={getErrorMessage(ordersQuery.error)}
            onRetry={() => void ordersQuery.refetch()}
          />
        ) : ordersData ? (
          ordersData.items.length === 0 ? (
            <StateView variant="empty" message="Chưa có dữ liệu đơn hàng phù hợp với bộ lọc hiện tại." />
          ) : (
            <div className="space-y-4">
              <OrderTable items={ordersData.items} />
              <Pagination meta={ordersData.meta} onPageChange={setPage} disabled={ordersQuery.isFetching} />
            </div>
          )
        ) : null
      ) : (
        <>
          {refundQuery.isLoading ? (
            <StateView variant="loading" rows={6} title="Đang tải hàng đợi hoàn tiền..." />
          ) : null}
          {refundQuery.isError ? (
            <StateView
              variant="error"
              title="Không lấy được hàng đợi hoàn tiền"
              message={getErrorMessage(refundQuery.error)}
              onRetry={() => void refundQuery.refetch()}
            />
          ) : null}
          {!refundQuery.isLoading && !refundQuery.isError ? (
            pagedRefundItems.length === 0 ? (
              <StateView variant="empty" title="Chưa có dữ liệu" message="Không có đơn hàng nào cần đối soát hoàn tiền." />
            ) : (
              <div className="space-y-4">
                <OrderTable items={pagedRefundItems} />
                <Pagination
                  meta={refundMeta}
                  onPageChange={(nextPage) => setRefundPage(nextPage)}
                  disabled={refundQuery.isFetching}
                />
              </div>
            )
          ) : null}
        </>
      )}
    </div>
  );
}
