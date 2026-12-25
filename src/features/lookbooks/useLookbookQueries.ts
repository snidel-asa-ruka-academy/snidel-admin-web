"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteLookbook, fetchAdminLookbooks, updateLookbookVisibility } from "./lookbookApi";

const AUTO_REFRESH_INTERVAL_MS = 60_000;
const LOOKBOOKS_QUERY_KEY = ["admin", "lookbooks"] as const;

export function useAdminLookbooksQuery(paused = false) {
  return useQuery({
    queryKey: LOOKBOOKS_QUERY_KEY,
    queryFn: fetchAdminLookbooks,
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useUpdateLookbookVisibilityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isPublic }: { id: number; isPublic: boolean }) =>
      updateLookbookVisibility(id, isPublic),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: LOOKBOOKS_QUERY_KEY });
    },
  });
}

export function useDeleteLookbookMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteLookbook(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: LOOKBOOKS_QUERY_KEY });
    },
  });
}
