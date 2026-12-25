"use client";

import { useState, type ReactNode } from "react";
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  RotateCcw,
  X,
  XCircle,
} from "lucide-react";
import { formatDateTimeVN } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { Textarea } from "@/components/ui/Textarea";
import { isApiError } from "@/types/problemDetail";
import type {
  ReturnRequestItem,
  ReturnRequestStatus,
  ReturnRequestType,
} from "@/features/aftersales/types";
import {
  useAdminReturnsQuery,
  useUpdateAdminReturnStatusMutation,
} from "@/features/aftersales/useAftersalesQueries";

const RETURN_TYPE_LABELS: Record<ReturnRequestType, string> = {
  EXCHANGE_SIZE: "Đổi size",
  RETURN_REFUND: "Trả hàng hoàn tiền",
  DEFECT_REPORT: "Báo lỗi sản phẩm",
};

const RETURN_STATUS_META: Record<ReturnRequestStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Chờ duyệt", tone: "warning" },
  APPROVED: { label: "Đã duyệt", tone: "info" },
  REJECTED: { label: "Từ chối", tone: "danger" },
  COMPLETED: { label: "Hoàn tất", tone: "success" },
};

type StatusFilter = "ALL" | ReturnRequestStatus;

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ duyệt" },
  { value: "APPROVED", label: "Đã duyệt" },
  { value: "REJECTED", label: "Từ chối" },
  { value: "COMPLETED", label: "Hoàn tất" },
];

const ACTION_META: Record<
  ReturnRequestStatus,
  { title: string; description: string; confirmLabel: string; variant: "primary" | "danger" }
> = {
  PENDING: {
    title: "Chuyển về chờ duyệt",
    description: "Yêu cầu sẽ quay lại trạng thái chờ duyệt.",
    confirmLabel: "Xác nhận",
    variant: "primary",
  },
  APPROVED: {
    title: "Duyệt yêu cầu",
    description: "Chấp nhận yêu cầu đổi size / trả hàng của khách.",
    confirmLabel: "Duyệt yêu cầu",
    variant: "primary",
  },
  REJECTED: {
    title: "Từ chối yêu cầu",
    description: "Từ chối yêu cầu này. Có thể ghi rõ lý do để lưu lại.",
    confirmLabel: "Từ chối",
    variant: "danger",
  },
  COMPLETED: {
    title: "Hoàn tất yêu cầu",
    description: "Đánh dấu yêu cầu đã được xử lý xong.",
    confirmLabel: "Hoàn tất",
    variant: "primary",
  },
};

function matchesFilter(item: ReturnRequestItem, filter: StatusFilter): boolean {
  if (filter === "ALL") return true;
  return item.status === filter;
}

function formatSizeFlow(item: ReturnRequestItem): string {
  const current = item.currentSize?.trim() || "—";
  if (item.requestedType !== "EXCHANGE_SIZE") return current;
  const requested = item.requestedSize?.trim() || "—";
  return `${current} → ${requested}`;
}

function formatContact(item: ReturnRequestItem): string[] {
  return [item.contactEmail, item.contactPhone].filter(
    (value): value is string => Boolean(value && value.trim()),
  );
}

function safeEvidenceImageUrl(value?: string | null): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function formatRequestedSizeStock(item: ReturnRequestItem): string {
  if (item.requestedSizeInStock === false) return "Hết hàng";
  if (item.requestedSizeStockCount !== null && item.requestedSizeStockCount !== undefined) {
    return `Còn ${item.requestedSizeStockCount} chiếc`;
  }
  return "Còn hàng";
}

function formatReturnActionError(error: unknown): string {
  if (
    isApiError(error) &&
    (error.code === "EXCHANGE_SIZE_OUT_OF_STOCK" ||
      error.detail.includes("EXCHANGE_SIZE_OUT_OF_STOCK"))
  ) {
    return "Không thể hoàn tất: size muốn đổi đã hết hàng. Vui lòng kiểm tra tồn kho hoặc bỏ chọn \"Tự động trừ kho size mới khi hoàn tất\" rồi thử lại.";
  }
  return getErrorMessage(error);
}

interface EvidenceThumbnailProps {
  url: string;
  orderCode: string;
}

function EvidenceThumbnail({ url, orderCode }: EvidenceThumbnailProps) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Xem ảnh bằng chứng của đơn ${orderCode}`}
      className="mt-2 inline-flex items-center gap-2 rounded-lg border border-greige bg-cream/60 p-1 pr-2 text-xs text-mocha transition-colors hover:border-charcoal/30 hover:text-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
    >
      <img
        src={url}
        alt={`Ảnh bằng chứng của đơn ${orderCode}`}
        className="h-10 w-10 rounded-md border border-greige object-cover"
        loading="lazy"
      />
      <span>Ảnh bằng chứng</span>
      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
    </a>
  );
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

export default function ReturnsPage() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    item: ReturnRequestItem;
    nextStatus: ReturnRequestStatus;
  } | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [restockReturnedItem, setRestockReturnedItem] = useState(true);
  const [processExchangeSwap, setProcessExchangeSwap] = useState(true);
  const [refundReference, setRefundReference] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  const returnsQuery = useAdminReturnsQuery();
  const statusMutation = useUpdateAdminReturnStatusMutation();

  const openAction = (item: ReturnRequestItem, nextStatus: ReturnRequestStatus) => {
    setActionError(null);
    setModalError(null);
    setAdminNote(item.adminNote ?? "");
    setRestockReturnedItem(true);
    setProcessExchangeSwap(true);
    setRefundReference("");
    setPendingAction({ item, nextStatus });
  };

  const closeAction = () => {
    if (statusMutation.isPending) return;
    setPendingAction(null);
    setModalError(null);
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    setModalError(null);
    const completingApproved =
      pendingAction.nextStatus === "COMPLETED" && pendingAction.item.status === "APPROVED";
    const isExchange = pendingAction.item.requestedType === "EXCHANGE_SIZE";
    try {
      await statusMutation.mutateAsync({
        id: pendingAction.item.id,
        status: pendingAction.nextStatus,
        adminNote: adminNote.trim() || undefined,
        ...(completingApproved
          ? {
              restockReturnedItem,
              ...(isExchange
                ? { processExchangeSwap }
                : { refundReference: refundReference.trim() || undefined }),
            }
          : {}),
      });
      setPendingAction(null);
      setAdminNote("");
    } catch (error) {
      setModalError(formatReturnActionError(error));
    }
  };

  const allItems = returnsQuery.data ?? [];
  const totalCount = allItems.length;
  const pendingCount = allItems.filter((item) => item.status === "PENDING").length;
  const approvedCount = allItems.filter((item) => item.status === "APPROVED").length;
  const rejectedCount = allItems.filter((item) => item.status === "REJECTED").length;
  const visibleItems = allItems.filter((item) => matchesFilter(item, filter));

  const actionMeta = pendingAction ? ACTION_META[pendingAction.nextStatus] : null;
  const showCompletionControls =
    pendingAction !== null &&
    pendingAction.nextStatus === "COMPLETED" &&
    pendingAction.item.status === "APPROVED";
  const isExchangeAction = pendingAction?.item.requestedType === "EXCHANGE_SIZE";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">
            Đổi / Trả hàng
          </h2>
          <p className="mt-1 text-sm text-mocha">
            Duyệt yêu cầu đổi size, trả hàng hoàn tiền và báo lỗi sản phẩm từ khách hàng.
          </p>
        </div>
        <RefreshButton
          onRefresh={() => void returnsQuery.refetch()}
          isFetching={returnsQuery.isFetching}
          dataUpdatedAt={returnsQuery.dataUpdatedAt}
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

      {returnsQuery.isLoading ? (
        <StateView variant="loading" rows={6} title="Đang tải yêu cầu đổi / trả hàng..." />
      ) : null}

      {returnsQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách yêu cầu"
          message={getErrorMessage(returnsQuery.error)}
          onRetry={() => void returnsQuery.refetch()}
        />
      ) : null}

      {!returnsQuery.isLoading && !returnsQuery.isError && returnsQuery.data ? (
        <>
          <section aria-label="Thống kê yêu cầu đổi trả" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Tổng yêu cầu"
              value={totalCount.toLocaleString("vi-VN")}
              hint="Toàn bộ yêu cầu đã ghi nhận"
              icon={<ClipboardList className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Chờ duyệt"
              value={pendingCount.toLocaleString("vi-VN")}
              hint="Cần admin xem xét và phản hồi"
              icon={<Clock className="h-4 w-4" />}
              accentColor="#C7929B"
            />
            <KpiCard
              label="Đã chấp nhận"
              value={approvedCount.toLocaleString("vi-VN")}
              hint="Đã duyệt, chờ hoàn tất xử lý"
              icon={<CheckCircle2 className="h-4 w-4" />}
              accentColor="#5B7A67"
            />
            <KpiCard
              label="Từ chối"
              value={rejectedCount.toLocaleString("vi-VN")}
              hint="Yêu cầu không được chấp nhận"
              icon={<XCircle className="h-4 w-4" />}
              accentColor="#7A6658"
            />
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Lọc theo trạng thái yêu cầu"
              className="inline-flex flex-wrap items-center gap-1 rounded-full border border-greige bg-white p-1"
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
              {totalCount.toLocaleString("vi-VN")} yêu cầu
            </p>
          </div>

          {totalCount === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có yêu cầu đổi / trả hàng"
              message="Khi khách hàng gửi yêu cầu đổi size hoặc trả hàng, chúng sẽ xuất hiện tại đây để duyệt."
            />
          ) : visibleItems.length === 0 ? (
            <StateView
              variant="empty"
              title="Không có yêu cầu phù hợp"
              message="Thử chọn bộ lọc trạng thái khác để xem thêm yêu cầu."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[1180px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Mã đơn
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Sản phẩm
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Loại yêu cầu
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Size hiện tại → muốn đổi
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Lý do
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Liên hệ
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
                    const statusMeta = RETURN_STATUS_META[item.status];
                    const contacts = formatContact(item);
                    const evidenceUrl = safeEvidenceImageUrl(item.evidenceImageUrl);
                    const showStockBadge =
                      item.requestedType === "EXCHANGE_SIZE" &&
                      item.requestedSizeInStock !== null &&
                      item.requestedSizeInStock !== undefined;
                    const isMutatingThis = statusMutation.isPending && pendingAction?.item.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        className="border-b border-greige/60 align-top transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-charcoal tabular-nums-lining">
                            {item.orderCode}
                          </p>
                          <p className="text-xs text-mocha tabular-nums-lining">#{item.id}</p>
                          <p className="text-xs text-mocha tabular-nums-lining">
                            {formatDateTimeVN(item.createdAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[220px] break-words font-medium text-charcoal">
                            {item.productName}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="info">{RETURN_TYPE_LABELS[item.requestedType]}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-charcoal tabular-nums-lining">
                            {formatSizeFlow(item)}
                          </span>
                          {showStockBadge ? (
                            <div className="mt-1.5">
                              <Badge tone={item.requestedSizeInStock ? "success" : "warning"}>
                                {formatRequestedSizeStock(item)}
                              </Badge>
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[280px] whitespace-pre-line break-words text-sm leading-relaxed text-charcoal">
                            {item.reason}
                          </p>
                          {item.adminNote ? (
                            <p className="mt-1 max-w-[280px] break-words text-xs text-mocha">
                              Ghi chú admin: {item.adminNote}
                            </p>
                          ) : null}
                          {evidenceUrl ? (
                            <EvidenceThumbnail url={evidenceUrl} orderCode={item.orderCode} />
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          {contacts.length > 0 ? (
                            contacts.map((contact) => (
                              <p key={contact} className="max-w-[200px] truncate text-xs text-charcoal">
                                {contact}
                              </p>
                            ))
                          ) : (
                            <span className="text-xs text-mocha">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.status === "PENDING" ? (
                              <>
                                <Button
                                  variant="primary"
                                  shape="rounded"
                                  size="sm"
                                  onClick={() => openAction(item, "APPROVED")}
                                  disabled={statusMutation.isPending && !isMutatingThis}
                                  aria-label={`Duyệt yêu cầu ${RETURN_TYPE_LABELS[item.requestedType]} của đơn ${item.orderCode}`}
                                >
                                  <Check className="h-4 w-4" aria-hidden="true" />
                                  Duyệt
                                </Button>
                                <Button
                                  variant="danger"
                                  shape="rounded"
                                  size="sm"
                                  onClick={() => openAction(item, "REJECTED")}
                                  disabled={statusMutation.isPending && !isMutatingThis}
                                  aria-label={`Từ chối yêu cầu của đơn ${item.orderCode}`}
                                >
                                  <X className="h-4 w-4" aria-hidden="true" />
                                  Từ chối
                                </Button>
                              </>
                            ) : null}
                            {item.status === "APPROVED" ? (
                              <Button
                                variant="primary"
                                shape="rounded"
                                size="sm"
                                onClick={() => openAction(item, "COMPLETED")}
                                disabled={statusMutation.isPending && !isMutatingThis}
                                aria-label={`Hoàn tất yêu cầu của đơn ${item.orderCode}`}
                              >
                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                Hoàn tất
                              </Button>
                            ) : null}
                            {item.status === "REJECTED" || item.status === "COMPLETED" ? (
                              <span className="text-xs text-mocha">Đã xử lý</span>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}

      <Modal
        open={pendingAction !== null}
        title={actionMeta?.title ?? "Cập nhật yêu cầu"}
        description={
          pendingAction && actionMeta
            ? `${pendingAction.item.orderCode} · ${pendingAction.item.productName} — ${actionMeta.description}`
            : undefined
        }
        onClose={closeAction}
        size="md"
        footer={
          <>
            <Button variant="ghost" shape="rounded" size="sm" onClick={closeAction} disabled={statusMutation.isPending}>
              Hủy
            </Button>
            <Button
              variant={actionMeta?.variant ?? "primary"}
              shape="rounded"
              size="sm"
              onClick={() => void handleConfirmAction()}
              isLoading={statusMutation.isPending}
            >
              {actionMeta?.confirmLabel ?? "Xác nhận"}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {showCompletionControls ? (
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 rounded-xl border border-greige bg-white px-3.5 py-3 text-sm text-charcoal">
                <input
                  type="checkbox"
                  checked={restockReturnedItem}
                  onChange={(event) => setRestockReturnedItem(event.target.checked)}
                  disabled={statusMutation.isPending}
                  className="mt-0.5 h-4 w-4 accent-charcoal"
                />
                <span>Tự động nhập lại 1 chiếc vào kho</span>
              </label>
              {isExchangeAction ? (
                <>
                  <label className="flex items-start gap-2.5 rounded-xl border border-greige bg-white px-3.5 py-3 text-sm text-charcoal">
                    <input
                      type="checkbox"
                      checked={processExchangeSwap}
                      onChange={(event) => setProcessExchangeSwap(event.target.checked)}
                      disabled={statusMutation.isPending}
                      className="mt-0.5 h-4 w-4 accent-charcoal"
                    />
                    <span>Tự động trừ kho size mới khi hoàn tất</span>
                  </label>
                  {pendingAction?.item.requestedSizeInStock === false ? (
                    <p className="text-xs text-warning">
                      Size muốn đổi hiện hết hàng. Bỏ chọn trừ kho nếu vẫn muốn hoàn tất yêu cầu.
                    </p>
                  ) : null}
                </>
              ) : (
                <Input
                  label="Mã tham chiếu hoàn tiền (tùy chọn)"
                  value={refundReference}
                  onChange={(event) => setRefundReference(event.target.value)}
                  disabled={statusMutation.isPending}
                  maxLength={120}
                  placeholder="Ví dụ: SEPAY-20261225-001"
                />
              )}
            </div>
          ) : null}
          <Textarea
            label="Ghi chú admin (không bắt buộc)"
            rows={3}
            maxLength={500}
            value={adminNote}
            onChange={(event) => setAdminNote(event.target.value)}
            placeholder="Ví dụ: Đã liên hệ khách, hẹn đổi size M vào chiều mai..."
            hint={`${adminNote.length}/500 ký tự`}
          />
          {modalError ? (
            <p role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
              {modalError}
            </p>
          ) : null}
          <p className="flex items-center gap-1.5 text-xs text-mocha">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Trạng thái sẽ được cập nhật ngay sau khi xác nhận.
          </p>
        </div>
      </Modal>
    </div>
  );
}
