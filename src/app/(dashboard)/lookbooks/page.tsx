"use client";

import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Eye,
  EyeOff,
  ExternalLink,
  MousePointerClick,
  Trash2,
} from "lucide-react";
import { formatDateTimeVN } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import type { AdminLookbook } from "@/features/lookbooks/types";
import {
  useAdminLookbooksQuery,
  useDeleteLookbookMutation,
  useUpdateLookbookVisibilityMutation,
} from "@/features/lookbooks/useLookbookQueries";

type StatusFilter = "ALL" | "PUBLIC" | "HIDDEN";

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PUBLIC", label: "Công khai" },
  { value: "HIDDEN", label: "Đã ẩn" },
];

function matchesFilter(lookbook: AdminLookbook, filter: StatusFilter): boolean {
  if (filter === "ALL") return true;
  return filter === "PUBLIC" ? lookbook.isPublic : !lookbook.isPublic;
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

export default function LookbooksPage() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminLookbook | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const lookbooksQuery = useAdminLookbooksQuery(deleteTarget !== null);
  const visibilityMutation = useUpdateLookbookVisibilityMutation();
  const deleteMutation = useDeleteLookbookMutation();

  const handleToggleVisibility = async (lookbook: AdminLookbook) => {
    setActionError(null);
    setTogglingId(lookbook.id);
    try {
      await visibilityMutation.mutateAsync({ id: lookbook.id, isPublic: !lookbook.isPublic });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
    } catch (error) {
      setActionError(getErrorMessage(error));
      setDeleteTarget(null);
    }
  };

  const data = lookbooksQuery.data;
  const allLookbooks = data ?? [];
  const totalCount = allLookbooks.length;
  const publicCount = allLookbooks.filter((lookbook) => lookbook.isPublic).length;
  const totalViews = allLookbooks.reduce((sum, lookbook) => sum + lookbook.viewCount, 0);
  const totalReferrals = allLookbooks.reduce((sum, lookbook) => sum + lookbook.referralCount, 0);
  const visibleLookbooks = allLookbooks.filter((lookbook) => matchesFilter(lookbook, filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">My Select</h2>
          <p className="mt-1 text-sm text-mocha">
            Kiểm duyệt bộ sưu tập do khách hàng tạo và theo dõi lượt xem, đơn referral.
          </p>
        </div>
        <RefreshButton
          onRefresh={() => void lookbooksQuery.refetch()}
          isFetching={lookbooksQuery.isFetching}
          dataUpdatedAt={lookbooksQuery.dataUpdatedAt}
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

      {lookbooksQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải bộ sưu tập..." /> : null}

      {lookbooksQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách bộ sưu tập"
          message={getErrorMessage(lookbooksQuery.error)}
          onRetry={() => void lookbooksQuery.refetch()}
        />
      ) : null}

      {!lookbooksQuery.isLoading && !lookbooksQuery.isError && data ? (
        <>
          <section aria-label="Thống kê bộ sưu tập" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Tổng bộ sưu tập"
              value={totalCount.toLocaleString("vi-VN")}
              hint="Toàn bộ bộ sưu tập đã tạo"
              icon={<BookOpen className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Đang công khai"
              value={publicCount.toLocaleString("vi-VN")}
              hint="Đang hiển thị công khai"
              icon={<Eye className="h-4 w-4" />}
              accentColor="#5B7A67"
            />
            <KpiCard
              label="Tổng lượt xem"
              value={totalViews.toLocaleString("vi-VN")}
              hint="Tổng lượt xem trên mọi bộ sưu tập"
              icon={<ExternalLink className="h-4 w-4" />}
              accentColor="#7A6658"
            />
            <KpiCard
              label="Tổng đơn referral"
              value={totalReferrals.toLocaleString("vi-VN")}
              hint="Đơn hàng phát sinh từ bộ sưu tập"
              icon={<MousePointerClick className="h-4 w-4" />}
              accentColor="#C7929B"
            />
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Lọc theo trạng thái bộ sưu tập"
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
                      active ? "bg-charcoal text-ivory" : "text-mocha hover:bg-beige/60 hover:text-charcoal"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-mocha tabular-nums-lining">
              Hiển thị {visibleLookbooks.length.toLocaleString("vi-VN")} / {totalCount.toLocaleString("vi-VN")} bộ sưu tập
            </p>
          </div>

          {totalCount === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có bộ sưu tập nào"
              message="Khi khách hàng tạo bộ sưu tập, chúng sẽ xuất hiện tại đây để kiểm duyệt."
            />
          ) : visibleLookbooks.length === 0 ? (
            <StateView
              variant="empty"
              title="Không có bộ sưu tập phù hợp"
              message="Thử chọn bộ lọc trạng thái khác để xem thêm bộ sưu tập."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-greige bg-white">
              <table className="w-full min-w-[1120px] text-left text-sm">
                <thead className="border-b border-greige bg-cream/80">
                  <tr>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Bộ sưu tập
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Người tạo
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Edition
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Số món
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Lượt xem
                    </th>
                    <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Referral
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
                  {visibleLookbooks.map((lookbook) => {
                    const isPublic = lookbook.isPublic;
                    const isToggling = togglingId === lookbook.id;
                    return (
                      <tr
                        key={lookbook.id}
                        className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3">
                          <p className="max-w-[240px] truncate font-medium text-charcoal">{lookbook.title}</p>
                          <p className="max-w-[240px] truncate text-xs text-mocha">/{lookbook.shareSlug}</p>
                          <p className="text-xs text-mocha tabular-nums-lining">
                            {formatDateTimeVN(lookbook.createdAt)}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[180px] truncate font-medium text-charcoal">
                            {lookbook.creatorName}
                          </p>
                          {lookbook.creatorEmail ? (
                            <p className="max-w-[180px] truncate text-xs text-mocha">
                              {lookbook.creatorEmail}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          {lookbook.editionCode ? (
                            <Badge tone="info">{lookbook.editionCode}</Badge>
                          ) : (
                            <span className="text-xs text-mocha">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums-lining">
                          {lookbook.itemCount.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums-lining">
                          {lookbook.viewCount.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums-lining">
                          {lookbook.referralCount.toLocaleString("vi-VN")}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={isPublic ? "success" : "neutral"}>
                            {isPublic ? "Công khai" : "Đã ẩn"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Button
                              variant={isPublic ? "secondary" : "primary"}
                              shape="rounded"
                              size="sm"
                              onClick={() => void handleToggleVisibility(lookbook)}
                              isLoading={isToggling}
                              disabled={togglingId !== null && !isToggling}
                              aria-label={`${isPublic ? "Ẩn" : "Hiện lại"} bộ sưu tập ${lookbook.title}`}
                            >
                              {isPublic ? (
                                <EyeOff className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              )}
                              {isPublic ? "Ẩn" : "Hiện lại"}
                            </Button>
                            <Button
                              variant="danger"
                              shape="rounded"
                              size="sm"
                              onClick={() => setDeleteTarget(lookbook)}
                              disabled={deleteMutation.isPending}
                              aria-label={`Xóa bộ sưu tập ${lookbook.title}`}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                              Xóa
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

      <Modal
        open={deleteTarget !== null}
        title="Xóa bộ sưu tập?"
        description="Hành động này không thể hoàn tác."
        size="md"
        onClose={() => {
          if (!deleteMutation.isPending) setDeleteTarget(null);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              shape="pill"
              size="sm"
              onClick={() => setDeleteTarget(null)}
              disabled={deleteMutation.isPending}
            >
              Hủy
            </Button>
            <Button
              variant="danger"
              shape="pill"
              size="sm"
              onClick={() => void handleConfirmDelete()}
              isLoading={deleteMutation.isPending}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Xóa vĩnh viễn
            </Button>
          </>
        }
      >
        {deleteTarget ? (
          <div className="space-y-2 text-sm text-charcoal">
            <p>
              Bạn sắp xóa bộ sưu tập <strong className="font-semibold">{deleteTarget.title}</strong> của{" "}
              <strong className="font-semibold">{deleteTarget.creatorName}</strong>.
            </p>
            <p className="text-xs text-mocha">
              Bộ sưu tập gồm {deleteTarget.itemCount.toLocaleString("vi-VN")} món,{" "}
              {deleteTarget.viewCount.toLocaleString("vi-VN")} lượt xem và{" "}
              {deleteTarget.referralCount.toLocaleString("vi-VN")} đơn referral sẽ bị gỡ khỏi hệ thống.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
