"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchAdminReviews, updateReviewStatus } from "./reviewApi";
import type { ReviewStatus } from "./types";

const AUTO_REFRESH_INTERVAL_MS = 60_000;

export function useAdminReviewsQuery(paused = false) {
  return useQuery({
    queryKey: ["admin", "reviews"],
    queryFn: () => fetchAdminReviews(),
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useUpdateReviewStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ReviewStatus }) =>
      updateReviewStatus(id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
    },
  });
}
