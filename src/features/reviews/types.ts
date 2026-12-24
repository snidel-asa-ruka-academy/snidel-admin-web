export type FitFeedback = "RUNS_SMALL" | "TRUE_TO_SIZE" | "RUNS_LARGE";

export type ReviewStatus = "PUBLISHED" | "HIDDEN";

export interface AdminReview {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  status: ReviewStatus;
  rating: number;
  fitFeedback: FitFeedback;
  reviewerName: string;
  purchasedSize?: string | null;
  heightCm?: number | null;
  weightKg?: number | null;
  comment: string;
  createdAt: string;
}

export interface UpdateReviewStatusPayload {
  status: ReviewStatus;
}
