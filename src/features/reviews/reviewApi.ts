import { apiRequest } from "@/lib/apiClient";
import type { AdminReview, ReviewStatus, UpdateReviewStatusPayload } from "./types";

export function fetchAdminReviews(status?: ReviewStatus): Promise<AdminReview[]> {
  return apiRequest<AdminReview[]>("/api/v1/admin/reviews", {
    query: { status },
  });
}

export function updateReviewStatus(id: number, status: ReviewStatus): Promise<AdminReview> {
  const payload: UpdateReviewStatusPayload = { status };
  return apiRequest<AdminReview>(`/api/v1/admin/reviews/${id}/status`, {
    method: "PATCH",
    body: payload,
  });
}
