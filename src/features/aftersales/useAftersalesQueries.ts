"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchAdminRestockList,
  fetchAdminRestockSummary,
  fetchAdminReturns,
  notifyRestockSubscription,
  notifyRestockVariant,
  updateAdminReturnStatus,
} from "./aftersalesApi";
import type {
  RestockStatus,
  ReturnRequestStatus,
  UpdateReturnStatusInput,
} from "./types";

const AUTO_REFRESH_INTERVAL_MS = 60_000;

export function useAdminRestockListQuery(status?: RestockStatus, paused = false) {
  return useQuery({
    queryKey: ["admin", "restock", "list", status ?? null],
    queryFn: () => fetchAdminRestockList(status),
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useAdminRestockSummaryQuery(paused = false) {
  return useQuery({
    queryKey: ["admin", "restock", "summary"],
    queryFn: () => fetchAdminRestockSummary(),
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

function useInvalidateRestock() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "restock"] });
  };
}

export function useNotifyRestockSubscriptionMutation() {
  const invalidate = useInvalidateRestock();
  return useMutation({
    mutationFn: (id: number) => notifyRestockSubscription(id),
    onSuccess: () => invalidate(),
  });
}

export function useNotifyRestockVariantMutation() {
  const invalidate = useInvalidateRestock();
  return useMutation({
    mutationFn: (variantId: number) => notifyRestockVariant(variantId),
    onSuccess: () => invalidate(),
  });
}

export function useAdminReturnsQuery(status?: ReturnRequestStatus, paused = false) {
  return useQuery({
    queryKey: ["admin", "returns", status ?? null],
    queryFn: () => fetchAdminReturns(status),
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

export function useUpdateAdminReturnStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      adminNote,
      restockReturnedItem,
      processExchangeSwap,
      refundReference,
    }: UpdateReturnStatusInput) =>
      updateAdminReturnStatus(id, {
        status,
        adminNote,
        restockReturnedItem,
        processExchangeSwap,
        refundReference,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "returns"] });
    },
  });
}
