"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ExternalLink, Gift, MailCheck, PackageOpen, Wallet } from "lucide-react";
import { formatDateTimeVN } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import type { AdminGift, GiftPaymentStatus, GiftStatus } from "@/features/gifts/types";
import { useAdminGiftsQuery } from "@/features/gifts/useGiftQueries";

const STORE_WEB_ORIGIN = "https://snidel-store-web.vercel.app";

type StatusFilter = "ALL" | GiftStatus;

const GIFT_STATUS_LABELS: Record<GiftStatus, string> = {
  PENDING_PAYMENT: "Chờ thanh toán",
  PAID_PENDING_CLAIM: "Đã thanh toán — chờ nhận",
  PENDING_CLAIM: "Chờ người nhận",
  CLAIMED: "Đã nhận",
  EXPIRED: "Hết hạn",
};

const GIFT_STATUS_TONES: Record<GiftStatus, BadgeTone> = {
  PENDING_PAYMENT: "warning",
  PAID_PENDING_CLAIM: "info",
  PENDING_CLAIM: "warning",
  CLAIMED: "success",
  EXPIRED: "neutral",
};

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING_PAYMENT", label: GIFT_STATUS_LABELS.PENDING_PAYMENT },
  { value: "PAID_PENDING_CLAIM", label: GIFT_STATUS_LABELS.PAID_PENDING_CLAIM },
  { value: "PENDING_CLAIM", label: GIFT_STATUS_LABELS.PENDING_CLAIM },
  { value: "CLAIMED", label: GIFT_STATUS_LABELS.CLAIMED },
  { value: "EXPIRED", label: GIFT_STATUS_LABELS.EXPIRED },
];

const GIFT_PAYMENT_LABELS: Record<GiftPaymentStatus, string> = {
  UNPAID: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  REFUNDED: "Đã hoàn tiền",
  EXPIRED: "Hết hạn",
};

const GIFT_PAYMENT_TONES: Record<GiftPaymentStatus, BadgeTone> = {
  UNPAID: "warning",
  PAID: "success",
  REFUNDED: "neutral",
  EXPIRED: "danger",
};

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

export default function GiftsPage() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");

  const giftsQuery = useAdminGiftsQuery();

  const data = giftsQuery.data;
  const allGifts = data ?? [];
  const totalCount = allGifts.length;
  const pendingPaymentCount = allGifts.filter((gift) => gift.status === "PENDING_PAYMENT").length;
  const awaitingClaimCount = allGifts.filter(
    (gift) => gift.status === "PAID_PENDING_CLAIM" || gift.status === "PENDING_CLAIM",
  ).length;
  const claimedCount = allGifts.filter((gift) => gift.status === "CLAIMED").length;
  const visibleGifts = filter === "ALL" ? allGifts : allGifts.filter((gift) => gift.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">Quà tặng</h2>
          <p className="mt-1 text-sm text-mocha">
            Theo dõi thiệp quà tặng trả trước và trạng thái người nhận khai thác.
          </p>
        </div>
        <RefreshButton
          onRefresh={() => void giftsQuery.refetch()}
          isFetching={giftsQuery.isFetching}
          dataUpdatedAt={giftsQuery.dataUpdatedAt}
        />
      </div>

      {giftsQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải danh sách quà tặng..." /> : null}

      {giftsQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách quà tặng"
          message={getErrorMessage(giftsQuery.error)}
          onRetry={() => void giftsQuery.refetch()}
        />
      ) : null}

      {!giftsQuery.isLoading && !giftsQuery.isError && data ? (
        <>
          <section aria-label="Thống kê quà tặng" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Tổng quà tặng"
              value={totalCount.toLocaleString("vi-VN")}
              hint="Toàn bộ thiệp quà đã tạo"
              icon={<Gift className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Chờ thanh toán"
              value={pendingPaymentCount.toLocaleString("vi-VN")}
              hint="Thiệp chưa hoàn tất thanh toán"
              icon={<Wallet className="h-4 w-4" />}
              accentColor="#9A6700"
            />
            <KpiCard
              label="Chờ người nhận"
              value={awaitingClaimCount.toLocaleString("vi-VN")}
              hint="Thiệp đã thanh toán / chờ khai thác"
              icon={<PackageOpen className="h-4 w-4" />}
              accentColor="#C79A4B"
            />
            <KpiCard
              label="Đã nhận"
              value={claimedCount.toLocaleString("vi-VN")}
              hint="Thiệp đã được người nhận khai thác"
              icon={<MailCheck className="h-4 w-4" />}
              accentColor="#5B7A67"
            />
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Lọc theo trạng thái quà tặng"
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
                      active ? "bg-charcoal text-ivory" : "text-mocha hover:bg-beige/60 hover:text-charcoal"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-mocha tabular-nums-lining">
              Hiển thị {visibleGifts.length.toLocaleString("vi-VN")} / {totalCount.toLocaleString("vi-VN")} quà tặng
            </p>
          </div>

          {totalCount === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có quà tặng nào"
              message="Khi khách hàng tạo thiệp quà tặng, chúng sẽ xuất hiện tại đây."
            />
          ) : visibleGifts.length === 0 ? (
            <StateView
              variant="empty"
              title="Không có quà tặng phù hợp"
              message="Thử chọn bộ lọc trạng thái khác để xem thêm quà tặng."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[1320px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Quà tặng
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Sản phẩm
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Người tặng
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Người nhận
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Size / Màu
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Trạng thái
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Thanh toán
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Mẫu thiệp / Đơn
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Thời gian
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Thiệp
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleGifts.map((gift) => (
                    <tr
                      key={gift.id}
                      className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                    >
                      <td className="px-4 py-3">
                        <p className="max-w-[200px] truncate font-mono text-xs text-charcoal">{gift.giftToken}</p>
                        <p className="text-xs text-mocha tabular-nums-lining">
                          Tạo {formatDateTimeVN(gift.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[220px] truncate font-medium text-charcoal">{gift.productTitle}</p>
                        <p className="max-w-[220px] truncate text-xs text-mocha">/{gift.productSlug}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="max-w-[160px] truncate font-medium text-charcoal">{gift.senderName}</p>
                      </td>
                      <td className="px-4 py-3">
                        {gift.recipientName ? (
                          <p className="max-w-[160px] truncate font-medium text-charcoal">{gift.recipientName}</p>
                        ) : (
                          <span className="text-xs text-mocha">Chưa khai thác</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-charcoal">
                          Size: {gift.selectedSize ?? <span className="text-mocha">—</span>}
                        </p>
                        <p className="text-xs text-charcoal">
                          Màu: {gift.selectedColor ?? <span className="text-mocha">—</span>}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={GIFT_STATUS_TONES[gift.status] ?? "neutral"}>
                          {GIFT_STATUS_LABELS[gift.status] ?? gift.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={GIFT_PAYMENT_TONES[gift.paymentStatus] ?? "neutral"}>
                          {GIFT_PAYMENT_LABELS[gift.paymentStatus] ?? gift.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-charcoal">Mẫu {gift.cardTheme || "—"}</p>
                        {gift.orderCode ? (
                          <Link
                            href={`/orders/${encodeURIComponent(gift.orderCode)}`}
                            className="font-mono text-xs font-medium text-charcoal underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
                          >
                            {gift.orderCode}
                          </Link>
                        ) : (
                          <p className="text-xs text-mocha">Không có đơn</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs text-mocha tabular-nums-lining">
                          Nhận: {gift.claimedAt ? formatDateTimeVN(gift.claimedAt) : "—"}
                        </p>
                        <p className="text-xs text-mocha tabular-nums-lining">
                          Gửi: {gift.scheduledSendAt ? formatDateTimeVN(gift.scheduledSendAt) : "—"}
                        </p>
                        <p className="text-xs text-mocha tabular-nums-lining">
                          Hết hạn: {gift.expiresAt ? formatDateTimeVN(gift.expiresAt) : "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <a
                          href={`${STORE_WEB_ORIGIN}/gift/${gift.giftToken}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Mở thiệp quà tặng ${gift.giftToken}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-charcoal underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-charcoal"
                        >
                          Mở thiệp
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
