"use client";

import { useState, type ReactNode } from "react";
import {
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Power,
  Ticket,
  TrendingUp,
} from "lucide-react";
import { formatDateTimeVN, formatVnd } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import { VoucherModal } from "@/features/vouchers/VoucherModal";
import type { DiscountType, Voucher } from "@/features/vouchers/types";
import {
  useAdminVouchersQuery,
  useUpdateVoucherStatusMutation,
} from "@/features/vouchers/useVoucherQueries";

const EXPIRING_SOON_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = {
  PERCENT: "Phần trăm",
  FIXED: "Cố định",
  FREESHIP: "Miễn phí vận chuyển",
};

type VoucherDisplayStatus = "active" | "locked" | "expired";

const VOUCHER_STATUS_META: Record<VoucherDisplayStatus, { label: string; tone: BadgeTone }> = {
  active: { label: "Hoạt động", tone: "success" },
  locked: { label: "Tạm khóa", tone: "warning" },
  expired: { label: "Hết hạn", tone: "danger" },
};

function isVoucherExpired(voucher: Voucher, now: number): boolean {
  if (!voucher.expiresAt) return false;
  const expiresMs = new Date(voucher.expiresAt).getTime();
  return !Number.isNaN(expiresMs) && expiresMs < now;
}

function resolveDisplayStatus(voucher: Voucher, now: number): VoucherDisplayStatus {
  if (isVoucherExpired(voucher, now)) return "expired";
  return voucher.active ? "active" : "locked";
}

function formatDiscountValue(voucher: Voucher): string {
  if (voucher.discountType === "PERCENT") {
    const base = `${voucher.discountValue}%`;
    if (voucher.maxDiscount !== null && voucher.maxDiscount !== undefined) {
      return `${base} · tối đa ${formatVnd(voucher.maxDiscount)}`;
    }
    return base;
  }
  if (voucher.discountType === "FIXED") {
    return formatVnd(voucher.discountValue);
  }
  return "Miễn phí vận chuyển";
}

function formatUsage(voucher: Voucher): string {
  if (voucher.usageLimit === null || voucher.usageLimit === undefined) {
    return `${voucher.usedCount.toLocaleString("vi-VN")} / ∞`;
  }
  return `${voucher.usedCount.toLocaleString("vi-VN")} / ${voucher.usageLimit.toLocaleString("vi-VN")}`;
}

function usagePercentage(voucher: Voucher): number | null {
  if (!voucher.usageLimit || voucher.usageLimit <= 0) return null;
  return Math.min(100, (voucher.usedCount / voucher.usageLimit) * 100);
}

function budgetPercentage(voucher: Voucher): number | null {
  if (!voucher.maxBudget || voucher.maxBudget <= 0) return null;
  return Math.min(100, ((voucher.usedBudget ?? 0) / voucher.maxBudget) * 100);
}

function voucherRulePills(voucher: Voucher): string[] {
  const pills: string[] = [];
  if (voucher.firstOrderOnly) pills.push("Đơn đầu");
  if (voucher.perUserLimit !== null && voucher.perUserLimit !== undefined) {
    pills.push(`Tối đa ${voucher.perUserLimit.toLocaleString("vi-VN")}/khách`);
  }
  return pills;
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

export default function VouchersPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const vouchersQuery = useAdminVouchersQuery(modalOpen);
  const statusMutation = useUpdateVoucherStatusMutation();

  const openCreate = () => {
    setEditingVoucher(null);
    setModalOpen(true);
  };

  const openEdit = (voucher: Voucher) => {
    setEditingVoucher(voucher);
    setModalOpen(true);
  };

  const handleToggleStatus = async (voucher: Voucher) => {
    setActionError(null);
    setTogglingId(voucher.id);
    try {
      await statusMutation.mutateAsync({
        voucherId: voucher.id,
        request: { active: !voucher.active },
      });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setTogglingId(null);
    }
  };

  const data = vouchersQuery.data;
  const now = Date.now();
  const totalCount = data?.length ?? 0;
  const activeCount = data
    ? data.filter((voucher) => voucher.active && !isVoucherExpired(voucher, now)).length
    : 0;
  const totalUsedCount = data
    ? data.reduce((sum, voucher) => sum + (voucher.usedCount ?? 0), 0)
    : 0;
  const expiringSoonCount = data
    ? data.filter((voucher) => {
        if (!voucher.active || isVoucherExpired(voucher, now) || !voucher.expiresAt) return false;
        const expiresMs = new Date(voucher.expiresAt).getTime();
        if (Number.isNaN(expiresMs)) return false;
        return expiresMs - now <= EXPIRING_SOON_WINDOW_MS;
      }).length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">Voucher</h2>
          <p className="mt-1 text-sm text-mocha">
            Quản lý mã giảm giá, giới hạn lượt dùng và thời hạn áp dụng cho gian hàng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton
            onRefresh={() => void vouchersQuery.refetch()}
            isFetching={vouchersQuery.isFetching}
            dataUpdatedAt={vouchersQuery.dataUpdatedAt}
          />
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Thêm voucher
          </Button>
        </div>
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

      {vouchersQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải voucher..." /> : null}

      {vouchersQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách voucher"
          message={getErrorMessage(vouchersQuery.error)}
          onRetry={() => void vouchersQuery.refetch()}
        />
      ) : null}

      {!vouchersQuery.isLoading && !vouchersQuery.isError && data ? (
        <>
          <section
            aria-label="Thống kê voucher"
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <KpiCard
              label="Tổng mã"
              value={totalCount.toLocaleString("vi-VN")}
              hint="Toàn bộ mã đã tạo"
              icon={<Ticket className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Đang hoạt động"
              value={activeCount.toLocaleString("vi-VN")}
              hint="Đang bật và còn thời hạn"
              icon={<CheckCircle2 className="h-4 w-4" />}
              accentColor="#5B7A67"
            />
            <KpiCard
              label="Tổng lượt dùng"
              value={totalUsedCount.toLocaleString("vi-VN")}
              hint="Tổng số lần đã áp dụng"
              icon={<TrendingUp className="h-4 w-4" />}
              accentColor="#7A6658"
            />
            <KpiCard
              label="Sắp hết hạn"
              value={expiringSoonCount.toLocaleString("vi-VN")}
              hint="Hết hạn trong 7 ngày tới"
              icon={<Clock className="h-4 w-4" />}
              accentColor="#C7929B"
            />
          </section>

          {data.length === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có dữ liệu voucher"
              message="Bấm “Thêm voucher” để tạo mã giảm giá đầu tiên."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[1240px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Mã / Tiêu đề
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Giảm giá
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Đơn tối thiểu
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Lượt dùng
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Ngân sách
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Hạn sử dụng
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
                  {data.map((voucher) => {
                    const displayStatus = resolveDisplayStatus(voucher, now);
                    const statusMeta = VOUCHER_STATUS_META[displayStatus];
                    const usagePct = usagePercentage(voucher);
                    const budgetPct = budgetPercentage(voucher);
                    const rulePills = voucherRulePills(voucher);
                    const isToggling = togglingId === voucher.id;
                    return (
                      <tr
                        key={voucher.id}
                        className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold uppercase tracking-[0.06em] text-charcoal tabular-nums-lining">
                            {voucher.code}
                          </p>
                          <p className="mt-0.5 max-w-[240px] truncate text-sm text-charcoal">
                            {voucher.title}
                          </p>
                          <p className="text-xs text-mocha tabular-nums-lining">#{voucher.id}</p>
                          {rulePills.length > 0 ? (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {rulePills.map((pill) => (
                                <span
                                  key={pill}
                                  className="rounded-full border border-greige bg-cream px-2 py-0.5 text-[11px] text-mocha"
                                >
                                  {pill}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs uppercase tracking-[0.08em] text-mocha">
                            {DISCOUNT_TYPE_LABELS[voucher.discountType]}
                          </p>
                          <p className="font-medium text-charcoal tabular-nums-lining">
                            {formatDiscountValue(voucher)}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right text-charcoal tabular-nums-lining">
                          {formatVnd(voucher.minOrderAmount ?? 0)}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-charcoal tabular-nums-lining">{formatUsage(voucher)}</p>
                          {usagePct !== null ? (
                            <div
                              className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-cream"
                              role="progressbar"
                              aria-label={`Lượt dùng voucher ${voucher.code}`}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-valuenow={Math.round(usagePct)}
                            >
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${usagePct}%`,
                                  backgroundColor: usagePct >= 100 ? "#C7929B" : "#5B7A67",
                                }}
                              />
                            </div>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          {voucher.maxBudget !== null && voucher.maxBudget !== undefined ? (
                            <>
                              <p className="text-charcoal tabular-nums-lining">
                                {formatVnd(voucher.usedBudget ?? 0)} / {formatVnd(voucher.maxBudget)}
                              </p>
                              {budgetPct !== null ? (
                                <div
                                  className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-cream"
                                  role="progressbar"
                                  aria-label={`Ngân sách voucher ${voucher.code}`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={Math.round(budgetPct)}
                                >
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${budgetPct}%`,
                                      backgroundColor: budgetPct >= 100 ? "#C7929B" : "#5B7A67",
                                    }}
                                  />
                                </div>
                              ) : null}
                            </>
                          ) : (
                            <span className="text-xs text-mocha">Không giới hạn</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                          {voucher.expiresAt ? (
                            <>
                              <span className="block text-charcoal">{formatDateTimeVN(voucher.expiresAt)}</span>
                              {voucher.startsAt ? (
                                <span className="mt-0.5 block">Từ {formatDateTimeVN(voucher.startsAt)}</span>
                              ) : null}
                            </>
                          ) : (
                            "Không giới hạn"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="secondary"
                              shape="rounded"
                              size="sm"
                              onClick={() => openEdit(voucher)}
                              aria-label={`Sửa voucher ${voucher.code}`}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                              Sửa
                            </Button>
                            <Button
                              variant={voucher.active ? "secondary" : "primary"}
                              shape="rounded"
                              size="sm"
                              onClick={() => void handleToggleStatus(voucher)}
                              isLoading={isToggling}
                              disabled={togglingId !== null && !isToggling}
                              aria-label={`${voucher.active ? "Tắt" : "Bật"} voucher ${voucher.code}`}
                            >
                              <Power className="h-4 w-4" aria-hidden="true" />
                              {voucher.active ? "Tắt" : "Bật"}
                            </Button>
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

      <VoucherModal
        open={modalOpen}
        voucher={editingVoucher}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
