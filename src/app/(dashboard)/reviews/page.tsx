"use client";

import { useState, type ReactNode } from "react";
import { Eye, EyeOff, MessageSquareText, Star } from "lucide-react";
import { formatDateTimeVN } from "@/lib/format";
import { getErrorMessage } from "@/lib/formErrors";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { StateView } from "@/components/ui/StateView";
import type { AdminReview, FitFeedback, ReviewStatus } from "@/features/reviews/types";
import {
  useAdminReviewsQuery,
  useUpdateReviewStatusMutation,
} from "@/features/reviews/useReviewQueries";

const FIT_FEEDBACK_LABELS: Record<FitFeedback, string> = {
  RUNS_SMALL: "Chạy nhỏ",
  TRUE_TO_SIZE: "Chuẩn size",
  RUNS_LARGE: "Hơi rộng",
};

const REVIEW_STATUS_META: Record<ReviewStatus, { label: string; tone: BadgeTone }> = {
  PUBLISHED: { label: "Đang hiển thị", tone: "success" },
  HIDDEN: { label: "Đang ẩn", tone: "neutral" },
};

type StatusFilter = "ALL" | ReviewStatus;

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "PUBLISHED", label: "Đang hiển thị" },
  { value: "HIDDEN", label: "Đang ẩn" },
];

function matchesFilter(review: AdminReview, filter: StatusFilter): boolean {
  if (filter === "ALL") return true;
  return review.status === filter;
}

function formatAverageRating(reviews: AdminReview[]): string {
  if (reviews.length === 0) return "—";
  const sum = reviews.reduce((total, review) => total + review.rating, 0);
  return (sum / reviews.length).toLocaleString("vi-VN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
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

function RatingStars({ rating, reviewerName }: { rating: number; reviewerName: string }) {
  const clamped = Math.max(1, Math.min(5, Math.round(rating)));
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${clamped} trên 5 sao — đánh giá của ${reviewerName}`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className="h-3.5 w-3.5"
          aria-hidden="true"
          style={{ color: index < clamped ? "#C7929B" : "#D4C9BC" }}
          fill={index < clamped ? "#C7929B" : "none"}
        />
      ))}
      <span className="ml-1.5 text-xs font-medium text-charcoal tabular-nums-lining">{clamped}/5</span>
    </span>
  );
}

export default function ReviewsPage() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const reviewsQuery = useAdminReviewsQuery();
  const statusMutation = useUpdateReviewStatusMutation();

  const handleToggleStatus = async (review: AdminReview) => {
    setActionError(null);
    setTogglingId(review.id);
    try {
      await statusMutation.mutateAsync({
        id: review.id,
        status: review.status === "PUBLISHED" ? "HIDDEN" : "PUBLISHED",
      });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setTogglingId(null);
    }
  };

  const data = reviewsQuery.data;
  const allReviews = data ?? [];
  const totalCount = allReviews.length;
  const publishedCount = allReviews.filter((review) => review.status === "PUBLISHED").length;
  const hiddenCount = allReviews.filter((review) => review.status === "HIDDEN").length;
  const visibleReviews = allReviews.filter((review) => matchesFilter(review, filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-charcoal md:text-[28px]">Đánh giá</h2>
          <p className="mt-1 text-sm text-mocha">
            Duyệt đánh giá sản phẩm và phản hồi form dáng từ khách hàng đã mua hàng.
          </p>
        </div>
        <RefreshButton
          onRefresh={() => void reviewsQuery.refetch()}
          isFetching={reviewsQuery.isFetching}
          dataUpdatedAt={reviewsQuery.dataUpdatedAt}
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

      {reviewsQuery.isLoading ? <StateView variant="loading" rows={6} title="Đang tải đánh giá..." /> : null}

      {reviewsQuery.isError ? (
        <StateView
          variant="error"
          title="Không lấy được danh sách đánh giá"
          message={getErrorMessage(reviewsQuery.error)}
          onRetry={() => void reviewsQuery.refetch()}
        />
      ) : null}

      {!reviewsQuery.isLoading && !reviewsQuery.isError && data ? (
        <>
          <section aria-label="Thống kê đánh giá" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Tổng đánh giá"
              value={totalCount.toLocaleString("vi-VN")}
              hint="Toàn bộ đánh giá đã ghi nhận"
              icon={<MessageSquareText className="h-4 w-4" />}
              accentColor="#1F1B1A"
            />
            <KpiCard
              label="Đang hiển thị"
              value={publishedCount.toLocaleString("vi-VN")}
              hint="Đang công khai trên cửa hàng"
              icon={<Eye className="h-4 w-4" />}
              accentColor="#5B7A67"
            />
            <KpiCard
              label="Đang ẩn"
              value={hiddenCount.toLocaleString("vi-VN")}
              hint="Đã ẩn khỏi gian hàng"
              icon={<EyeOff className="h-4 w-4" />}
              accentColor="#C7929B"
            />
            <KpiCard
              label="Điểm trung bình"
              value={formatAverageRating(allReviews)}
              hint={totalCount > 0 ? "Trung bình trên 5 sao" : "Chưa có đánh giá"}
              icon={<Star className="h-4 w-4" />}
              accentColor="#7A6658"
            />
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Lọc theo trạng thái đánh giá"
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
              Hiển thị {visibleReviews.length.toLocaleString("vi-VN")} / {totalCount.toLocaleString("vi-VN")} đánh giá
            </p>
          </div>

          {totalCount === 0 ? (
            <StateView
              variant="empty"
              title="Chưa có dữ liệu đánh giá"
              message="Khi khách hàng gửi đánh giá sản phẩm, chúng sẽ xuất hiện tại đây để duyệt."
            />
          ) : visibleReviews.length === 0 ? (
            <StateView
              variant="empty"
              title="Không có đánh giá phù hợp"
              message="Thử chọn bộ lọc trạng thái khác để xem thêm đánh giá."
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
                      Khách hàng
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Số sao
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Form dáng
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Nhận xét
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mocha">
                      Ngày tạo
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
                  {visibleReviews.map((review) => {
                    const statusMeta = REVIEW_STATUS_META[review.status];
                    const isPublished = review.status === "PUBLISHED";
                    const isToggling = togglingId === review.id;
                    return (
                      <tr
                        key={review.id}
                        className="border-b border-greige/60 transition-colors last:border-b-0 hover:bg-cream/50"
                      >
                        <td className="px-4 py-3">
                          <p className="max-w-[220px] truncate font-medium text-charcoal">
                            {review.productName}
                          </p>
                          <p className="max-w-[220px] truncate text-xs text-mocha">/{review.productSlug}</p>
                          <p className="text-xs text-mocha tabular-nums-lining">#{review.id}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[180px] truncate font-medium text-charcoal">
                            {review.reviewerName}
                          </p>
                          {review.purchasedSize ? (
                            <p className="text-xs text-mocha">Size đã mua: {review.purchasedSize}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3">
                          <RatingStars rating={review.rating} reviewerName={review.reviewerName} />
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="info">{FIT_FEEDBACK_LABELS[review.fitFeedback]}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <p className="max-w-[340px] whitespace-pre-line break-words text-sm leading-relaxed text-charcoal">
                            {review.comment}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-mocha tabular-nums-lining">
                          {formatDateTimeVN(review.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant={isPublished ? "secondary" : "primary"}
                            shape="rounded"
                            size="sm"
                            onClick={() => void handleToggleStatus(review)}
                            isLoading={isToggling}
                            disabled={togglingId !== null && !isToggling}
                            aria-label={`${isPublished ? "Ẩn" : "Hiện lại"} đánh giá của ${review.reviewerName}`}
                          >
                            {isPublished ? (
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            )}
                            {isPublished ? "Ẩn" : "Hiện lại"}
                          </Button>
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
    </div>
  );
}
