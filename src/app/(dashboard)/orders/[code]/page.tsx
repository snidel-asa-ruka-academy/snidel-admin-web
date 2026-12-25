"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ImagePlus, PackageCheck, Printer, RotateCcw, Truck, XCircle } from "lucide-react";
import {
  ACTOR_TYPE_LABELS,
  formatDateTimeVN,
  formatVnd,
  ORDER_STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  resolveProductImageUrl,
  SHIPMENT_STATUS_LABELS,
} from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import {
  orderStatusTone,
  orderTypeTone,
  paymentMethodTone,
  paymentStatusTone,
  shipmentStatusTone,
} from "@/lib/statusTone";
import type { Shipment, TransitionOrderStatusRequest } from "@/types/api";
import { dispatchOrderShipment } from "@/features/analytics/analyticsApi";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { Textarea } from "@/components/ui/Textarea";
import { RefundModal } from "@/features/orders/RefundModal";
import { ShipmentModal } from "@/features/orders/ShipmentModal";
import {
  useCreateShipmentMutation,
  useOrderDetailQuery,
  useRequestPreorderBalanceMutation,
  useTransitionOrderStatusMutation,
} from "@/features/orders/useOrderQueries";

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-xs text-mocha">{label}</dt>
      <dd className="text-right text-sm text-charcoal">{children}</dd>
    </div>
  );
}

export default function OrderDetailPage() {
  const params = useParams<{ code: string }>();
  const orderCode = typeof params?.code === "string" ? params.code : "";

  const transitionMutation = useTransitionOrderStatusMutation(orderCode);
  const createShipmentMutation = useCreateShipmentMutation(orderCode);
  const requestBalanceMutation = useRequestPreorderBalanceMutation(orderCode);

  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectFieldError, setRejectFieldError] = useState<string | null>(null);
  const [rejectFormError, setRejectFormError] = useState<string | null>(null);

  const [failureOpen, setFailureOpen] = useState(false);
  const [restock, setRestock] = useState(true);
  const [failureError, setFailureError] = useState<string | null>(null);

  const [shipmentModal, setShipmentModal] = useState<{ open: boolean; shipment: Shipment | null }>({
    open: false,
    shipment: null,
  });
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundDefaultReason, setRefundDefaultReason] = useState<string | undefined>(undefined);

  const anyModalOpen = rejectOpen || failureOpen || shipmentModal.open || refundOpen;
  const detailQuery = useOrderDetailQuery(
    orderCode,
    true,
    anyModalOpen ? false : undefined,
  );

  const submitTransition = async (
    request: TransitionOrderStatusRequest,
    successMessage: string,
  ): Promise<boolean> => {
    setActionError(null);
    setFeedback(null);
    try {
      await transitionMutation.mutateAsync(request);
      setFeedback(successMessage);
      return true;
    } catch (error) {
      setActionError(getErrorMessage(error));
      return false;
    }
  };

  const handleConfirm = async () => {
    setBusyAction("confirm");
    const ok = await submitTransition({ targetStatus: "CONFIRMED" }, "Đã xác nhận đơn hàng.");
    const currentOrder = detailQuery.data;
    // Gift shadow orders only get items/address after the recipient claims; no early shipment.
    if (
      ok &&
      currentOrder &&
      currentOrder.orderType !== "GIFT" &&
      (currentOrder.shipments?.length ?? 0) === 0
    ) {
      try {
        const dispatched = await dispatchOrderShipment(currentOrder.orderCode);
        void detailQuery.refetch();
        setFeedback(`Đã xác nhận đơn hàng. ${dispatched.message}`);
      } catch (error) {
        setActionError(
          `Đã xác nhận đơn hàng nhưng tự động tạo vận đơn thất bại: ${getErrorMessage(error)}`,
        );
      }
    }
    setBusyAction(null);
  };

  const handleComplete = async () => {
    setBusyAction("complete");
    await submitTransition({ targetStatus: "COMPLETED" }, "Đã hoàn tất đơn hàng.");
    setBusyAction(null);
  };

  const handleRequestPreorderBalance = async () => {
    setActionError(null);
    setFeedback(null);
    setBusyAction("balance");
    try {
      const session = await requestBalanceMutation.mutateAsync();
      setFeedback(
        session.checkoutUrl
          ? `Đã gửi yêu cầu thanh toán phần còn lại. Link thanh toán SePay: ${session.checkoutUrl}`
          : "Đã gửi yêu cầu thanh toán phần còn lại và thông báo cho khách hàng.",
      );
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setBusyAction(null);
    }
  };

  const openReject = () => {
    setRejectReason("");
    setRejectFieldError(null);
    setRejectFormError(null);
    setRejectOpen(true);
  };

  const handleRejectSubmit = async () => {
    setRejectFieldError(null);
    setRejectFormError(null);
    const trimmedReason = rejectReason.trim();
    if (!trimmedReason) {
      setRejectFieldError("Vui lòng nhập lý do từ chối đơn hàng.");
      return;
    }
    setBusyAction("reject");
    try {
      const ok = await submitTransition(
        { targetStatus: "REJECTED", reason: trimmedReason },
        "Đã từ chối đơn hàng.",
      );
      if (ok) {
        setRejectOpen(false);
        const currentOrder = detailQuery.data;
        if (
          currentOrder &&
          (currentOrder.paymentStatus === "PAID" || currentOrder.paymentStatus === "PARTIALLY_REFUNDED")
        ) {
          setRefundDefaultReason(trimmedReason);
          setRefundOpen(true);
        }
      } else {
        setRejectFormError(null);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const openFailure = () => {
    setRestock(true);
    setFailureError(null);
    setFailureOpen(true);
  };

  const handleFailureSubmit = async () => {
    setFailureError(null);
    setBusyAction("failure");
    try {
      const ok = await submitTransition(
        { targetStatus: "DELIVERY_FAILED", reason: "Giao hàng thất bại.", restock },
        "Đã ghi nhận giao hàng thất bại.",
      );
      if (ok) {
        setFailureOpen(false);
      }
    } finally {
      setBusyAction(null);
    }
  };

  if (detailQuery.isLoading) {
    return <StateView variant="loading" rows={8} title="Đang tải chi tiết đơn hàng..." />;
  }
  if (detailQuery.isError) {
    return (
      <StateView
        variant="error"
        title="Không lấy được chi tiết đơn hàng"
        message={getErrorMessage(detailQuery.error)}
        onRetry={() => void detailQuery.refetch()}
      />
    );
  }
  const order = detailQuery.data;
  if (!order) {
    return <StateView variant="loading" rows={8} title="Đang tải chi tiết đơn hàng..." />;
  }

  const shipments = order.shipments ?? [];
  const history = order.statusHistory ?? [];
  const hasReturnedShipment = shipments.some((shipment) => shipment.status === "RETURNED");
  const canRefund = order.paymentStatus === "PAID" || order.paymentStatus === "PARTIALLY_REFUNDED";
  const isGiftPendingClaim = order.orderType === "GIFT" && order.status === "PENDING";
  const isPreorder = order.orderType === "PREORDER";
  const canRequestBalance =
    isPreorder && order.paymentStatus === "PARTIALLY_PAID" && (order.remainingAmount ?? 0) > 0;
  const hasPrimaryActions =
    order.status === "PENDING" || order.status === "CONFIRMED" || order.status === "SHIPPING";

  return (
    <div className="space-y-6">
      <Link
        href="/orders"
        className="inline-flex min-h-[44px] items-center gap-2 text-sm text-mocha transition-colors hover:text-charcoal print:hidden"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Danh sách đơn hàng
      </Link>

      <section className="rounded-2xl border border-greige bg-white p-5 sm:p-6 print:border-0 print:p-0">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-mocha">Mã đơn hàng</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-charcoal tabular-nums-lining">
              {order.orderCode}
            </h2>
            <p className="mt-2 text-xs text-mocha tabular-nums-lining">
              Tạo lúc: {formatDateTimeVN(order.createdAt)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {order.orderType && order.orderType !== "STANDARD" ? (
              <Badge tone={orderTypeTone(order.orderType)}>{ORDER_TYPE_LABELS[order.orderType]}</Badge>
            ) : null}
            <Badge tone={orderStatusTone(order.status)}>{ORDER_STATUS_LABELS[order.status]}</Badge>
            <Badge tone={paymentMethodTone(order.paymentMethod)}>
              {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            </Badge>
            <Badge tone={paymentStatusTone(order.paymentStatus)}>
              {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </Badge>
            <div className="flex items-center gap-2 print:hidden">
              <RefreshButton
                onRefresh={() => void detailQuery.refetch()}
                isFetching={detailQuery.isFetching}
                dataUpdatedAt={detailQuery.dataUpdatedAt}
              />
              <Button
                variant="secondary"
                shape="rounded"
                size="sm"
                onClick={() => window.print()}
                aria-label="In hóa đơn"
                title="In hóa đơn"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>In hóa đơn</span>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-greige bg-white p-5 sm:p-6 print:hidden">
        <h3 className="text-lg font-semibold text-charcoal">Thao tác xử lý</h3>

        {feedback ? (
          <div role="status" className="rounded-xl border border-success/30 bg-success/10 px-3.5 py-3 text-sm text-success">
            {feedback}
          </div>
        ) : null}
        {actionError ? (
          <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
            {actionError}
          </div>
        ) : null}

        {isGiftPendingClaim ? (
          <div
            role="note"
            className="rounded-xl border border-greige bg-sky/40 px-3.5 py-3 text-sm text-charcoal"
          >
            Đơn quà tặng — đang chờ người nhận chọn size và địa chỉ
          </div>
        ) : null}

        {!hasPrimaryActions && !canRefund ? (
          <p className="text-sm text-mocha">
            Đơn hàng đã ở trạng thái kết thúc, không còn thao tác chuyển trạng thái khả dụng.
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          {order.status === "PENDING" ? (
            <>
              <Button
                onClick={() => void handleConfirm()}
                isLoading={busyAction === "confirm"}
                disabled={busyAction !== null}
              >
                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                Xác nhận đơn hàng
              </Button>
              <Button
                variant="danger"
                onClick={openReject}
                disabled={busyAction !== null}
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Từ chối đơn
              </Button>
            </>
          ) : null}

          {order.status === "CONFIRMED" ? (
            <>
              <Button
                onClick={() => setShipmentModal({ open: true, shipment: null })}
                disabled={busyAction !== null || isGiftPendingClaim}
                title={
                  isGiftPendingClaim
                    ? "Người nhận chưa chọn size và địa chỉ giao hàng."
                    : undefined
                }
              >
                <Truck className="h-4 w-4" aria-hidden="true" />
                Tạo vận đơn giao hàng
              </Button>
              <Button
                variant="danger"
                onClick={openReject}
                disabled={busyAction !== null}
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Từ chối đơn
              </Button>
            </>
          ) : null}

          {order.status === "SHIPPING" ? (
            <>
              <Button
                onClick={() => void handleComplete()}
                isLoading={busyAction === "complete"}
                disabled={busyAction !== null}
              >
                <PackageCheck className="h-4 w-4" aria-hidden="true" />
                Hoàn tất đơn hàng
              </Button>
              <Button
                variant="danger"
                onClick={openFailure}
                disabled={busyAction !== null || !hasReturnedShipment}
                title={
                  hasReturnedShipment
                    ? undefined
                    : "Cần vận đơn ở trạng thái Đã hoàn kho (RETURNED) trước khi ghi nhận giao thất bại."
                }
              >
                <XCircle className="h-4 w-4" aria-hidden="true" />
                Giao thất bại
              </Button>
            </>
          ) : null}

          {canRequestBalance ? (
            <Button
              variant="secondary"
              onClick={() => void handleRequestPreorderBalance()}
              isLoading={busyAction === "balance"}
              disabled={busyAction !== null}
            >
              Gửi yêu cầu thanh toán phần còn lại
            </Button>
          ) : null}

          {canRefund ? (
            <Button
              variant="secondary"
              onClick={() => {
                setRefundDefaultReason(undefined);
                setRefundOpen(true);
              }}
              disabled={busyAction !== null}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Ghi nhận hoàn tiền
            </Button>
          ) : null}
        </div>

        {order.status === "SHIPPING" && !hasReturnedShipment ? (
          <p className="text-xs text-mocha">
            Để ghi nhận “Giao thất bại”, vận đơn cần được cập nhật sang trạng thái “Đã hoàn kho (RETURNED)” trước.
          </p>
        ) : null}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-greige bg-white p-5 sm:p-6 print:break-inside-avoid print:border-greige/60">
          <h3 className="text-lg font-semibold text-charcoal">Thông tin người nhận</h3>
          <dl className="space-y-3">
            <InfoRow label="Họ tên">{order.recipientName}</InfoRow>
            <InfoRow label="Điện thoại">
              <span className="tabular-nums-lining">{order.recipientPhone}</span>
            </InfoRow>
            <InfoRow label="Địa chỉ">{order.shippingAddress}</InfoRow>
            <InfoRow label="Ghi chú">{order.note || "—"}</InfoRow>
          </dl>
        </section>

        <section className="space-y-4 rounded-2xl border border-greige bg-white p-5 sm:p-6 print:break-inside-avoid print:border-greige/60">
          <h3 className="text-lg font-semibold text-charcoal">Thanh toán &amp; tổng quan</h3>
          <dl className="space-y-3">
            <InfoRow label="Tạm tính">
              <span className="tabular-nums-lining">{formatVnd(order.subtotal)}</span>
            </InfoRow>
            <InfoRow label="Phí vận chuyển">
              <span className="tabular-nums-lining">{formatVnd(order.shippingFee)}</span>
            </InfoRow>
            <InfoRow label="Giảm giá">
              <span className="tabular-nums-lining">{formatVnd(order.discountAmount)}</span>
            </InfoRow>
            <InfoRow label="Tổng thanh toán">
              <span className="font-semibold tabular-nums-lining">{formatVnd(order.totalAmount)}</span>
            </InfoRow>
            {isPreorder ? (
              <>
                <InfoRow label="Tiền đặt cọc">
                  <span className="tabular-nums-lining">{formatVnd(order.depositAmount ?? 0)}</span>
                </InfoRow>
                <InfoRow label="Còn phải thu">
                  <span className="tabular-nums-lining">{formatVnd(order.remainingAmount ?? 0)}</span>
                </InfoRow>
                {order.balanceDueAt ? (
                  <InfoRow label="Hạn thanh toán phần còn lại">
                    <span className="tabular-nums-lining">{formatDateTimeVN(order.balanceDueAt)}</span>
                  </InfoRow>
                ) : null}
              </>
            ) : null}
            {order.paymentExpiresAt ? (
              <InfoRow label="Hết hạn thanh toán">
                <span className="tabular-nums-lining">{formatDateTimeVN(order.paymentExpiresAt)}</span>
              </InfoRow>
            ) : null}
            {order.cancelReason ? <InfoRow label="Lý do hủy/từ chối">{order.cancelReason}</InfoRow> : null}
            {order.cancelledBy ? (
              <InfoRow label="Người hủy/từ chối">{ACTOR_TYPE_LABELS[order.cancelledBy]}</InfoRow>
            ) : null}
          </dl>
        </section>
      </div>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-charcoal">Sản phẩm ({order.items.length})</h3>
        {order.items.length === 0 ? (
          <StateView variant="empty" compact title="Chưa có dữ liệu sản phẩm" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-greige bg-cream/80">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Sản phẩm</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Phân loại</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Đơn giá</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Số lượng</th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {resolveProductImageUrl(item.imageUrl) ? (
                          <img
                            src={resolveProductImageUrl(item.imageUrl) ?? ""}
                            alt={item.productName}
                            className="h-14 w-11 rounded-lg border border-greige bg-cream object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-11 items-center justify-center rounded-lg border border-greige bg-cream text-mocha">
                            <ImagePlus className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-charcoal">{item.productName}</p>
                          <p className="text-xs text-mocha tabular-nums-lining">SKU: {item.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-charcoal">
                      <span className="tabular-nums-lining">
                        {item.colorName} / {item.size}
                      </span>
                      {item.fulfillmentGroup ? (
                        <Badge
                          tone={item.fulfillmentGroup === "PREORDER" ? "warning" : "neutral"}
                          className="mt-1"
                        >
                          {item.fulfillmentGroup === "PREORDER" ? "PRE-ORDER" : "Sẵn hàng"}
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                      {formatVnd(item.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">{item.quantity}</td>
                    <td className="px-4 py-3 text-right font-medium text-charcoal tabular-nums-lining">
                      {formatVnd(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-charcoal">Vận đơn ({shipments.length})</h3>
        {shipments.length === 0 ? (
          <StateView
            variant="empty"
            compact
            title="Chưa có vận đơn"
            message={
              order.status === "CONFIRMED"
                ? "Tạo vận đơn giao hàng từ khu vực Thao tác xử lý."
                : undefined
            }
          />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {shipments.map((shipment) => (
              <div key={shipment.id} className="space-y-4 rounded-2xl border border-greige bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-charcoal">{shipment.carrier}</p>
                    <p className="text-xs text-mocha tabular-nums-lining">
                      Mã vận đơn: {shipment.trackingCode || "—"} • #{shipment.id}
                    </p>
                  </div>
                  <Badge tone={shipmentStatusTone(shipment.status)}>
                    {SHIPMENT_STATUS_LABELS[shipment.status]}
                  </Badge>
                </div>
                <dl className="space-y-2">
                  <InfoRow label="Phí vận chuyển thực tế">
                    <span className="tabular-nums-lining">{formatVnd(shipment.shippingFeeActual)}</span>
                  </InfoRow>
                  <InfoRow label="Tiền thu hộ COD">
                    <span className="tabular-nums-lining">{formatVnd(shipment.codAmount)}</span>
                  </InfoRow>
                  <InfoRow label="Thời điểm thu COD">
                    <span className="tabular-nums-lining">{formatDateTimeVN(shipment.codCollectedAt)}</span>
                  </InfoRow>
                  <InfoRow label="Thời điểm đối soát COD">
                    <span className="tabular-nums-lining">{formatDateTimeVN(shipment.codRemittedAt)}</span>
                  </InfoRow>
                  <InfoRow label="Giao cho vận chuyển">
                    <span className="tabular-nums-lining">{formatDateTimeVN(shipment.shippedAt)}</span>
                  </InfoRow>
                  <InfoRow label="Giao hàng thành công">
                    <span className="tabular-nums-lining">{formatDateTimeVN(shipment.deliveredAt)}</span>
                  </InfoRow>
                  <InfoRow label="Ngày tạo vận đơn">
                    <span className="tabular-nums-lining">{formatDateTimeVN(shipment.createdAt)}</span>
                  </InfoRow>
                </dl>
                <div className="flex justify-end print:hidden">
                  <Button
                    variant="secondary"
                    shape="rounded"
                    size="sm"
                    onClick={() => setShipmentModal({ open: true, shipment })}
                    aria-label={`Cập nhật vận đơn ${shipment.id}`}
                  >
                    Cập nhật vận đơn
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-lg font-semibold text-charcoal">Lịch sử trạng thái</h3>
        {history.length === 0 ? (
          <StateView variant="empty" compact title="Chưa có dữ liệu lịch sử" />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-greige bg-cream/80">
                <tr>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Thời gian</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Chuyển trạng thái</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Người thực hiện</th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">Lý do</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry, index) => (
                  <tr
                    key={`${entry.createdAt}-${entry.toStatus}-${index}`}
                    className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                  >
                    <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                      {formatDateTimeVN(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {entry.fromStatus ? (
                          <>
                            <Badge tone={orderStatusTone(entry.fromStatus)}>
                              {ORDER_STATUS_LABELS[entry.fromStatus]}
                            </Badge>
                            <span aria-hidden="true" className="text-mocha">
                              →
                            </span>
                          </>
                        ) : null}
                        <Badge tone={orderStatusTone(entry.toStatus)}>
                          {ORDER_STATUS_LABELS[entry.toStatus]}
                        </Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-charcoal">{ACTOR_TYPE_LABELS[entry.actorType]}</td>
                    <td className="px-4 py-3 text-mocha">{entry.reason || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={rejectOpen}
        title="Từ chối đơn hàng"
        description={`Đơn ${order.orderCode} sẽ chuyển sang trạng thái Từ chối và hoàn lại tồn kho.`}
        onClose={() => {
          if (busyAction !== "reject") setRejectOpen(false);
        }}
        size="md"
      >
        <div className="space-y-4">
          {actionError ? (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
              {actionError}
            </div>
          ) : null}
          <Textarea
            label="Lý do từ chối"
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
            error={rejectFieldError ?? undefined}
            disabled={busyAction === "reject"}
            rows={3}
            maxLength={500}
            placeholder="Ví dụ: Hết hàng màu/kích cỡ đã đặt..."
          />
          {rejectFormError ? <p className="text-xs text-danger">{rejectFormError}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              disabled={busyAction === "reject"}
              onClick={() => setRejectOpen(false)}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={busyAction === "reject"}
              onClick={() => void handleRejectSubmit()}
            >
              Xác nhận từ chối
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={failureOpen}
        title="Ghi nhận giao hàng thất bại"
        description={`Đơn ${order.orderCode} cần vận đơn đã ở trạng thái Đã hoàn kho (RETURNED).`}
        onClose={() => {
          if (busyAction !== "failure") setFailureOpen(false);
        }}
        size="md"
      >
        <div className="space-y-4">
          {actionError || failureError ? (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-3 text-sm text-danger">
              {actionError ?? failureError}
            </div>
          ) : null}
          <label className="flex min-h-[44px] cursor-pointer items-start gap-2 text-sm text-charcoal">
            <input
              type="checkbox"
              checked={restock}
              onChange={(event) => setRestock(event.target.checked)}
              disabled={busyAction === "failure"}
              className="mt-1 h-4 w-4 rounded border-greige accent-charcoal"
            />
            <span>
              Hoàn lại tồn kho cho sản phẩm trong đơn
              <span className="mt-1 block text-xs text-mocha">
                Bỏ chọn nếu hàng không còn khả dụng để nhập lại kho bán.
              </span>
            </span>
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              disabled={busyAction === "failure"}
              onClick={() => setFailureOpen(false)}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              isLoading={busyAction === "failure"}
              onClick={() => void handleFailureSubmit()}
            >
              Xác nhận giao thất bại
            </Button>
          </div>
        </div>
      </Modal>

      <ShipmentModal
        open={shipmentModal.open}
        shipment={shipmentModal.shipment}
        orderCode={order.orderCode}
        onClose={() => setShipmentModal({ open: false, shipment: null })}
      />

      <RefundModal
        open={refundOpen}
        order={order}
        defaultReason={refundDefaultReason}
        onClose={() => {
          setRefundOpen(false);
          setRefundDefaultReason(undefined);
        }}
        onRefunded={(result) => {
          setFeedback(
            `Đã ghi nhận hoàn tiền ${formatVnd(result.amount)} (giao dịch #${result.transactionId}, trạng thái thanh toán: ${PAYMENT_STATUS_LABELS[result.orderPaymentStatus]}).`,
          );
        }}
      />
    </div>
  );
}
