"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateVoucherPayload,
  UpdateVoucherPayload,
  UpdateVoucherStatusPayload,
} from "./types";
import { createVoucher, listAdminVouchers, updateVoucher, updateVoucherStatus } from "./voucherApi";

const AUTO_REFRESH_INTERVAL_MS = 60_000;

export function useAdminVouchersQuery(paused = false) {
  return useQuery({
    queryKey: ["admin", "vouchers"],
    queryFn: listAdminVouchers,
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}

function invalidateVouchers(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["admin", "vouchers"] });
}

export function useCreateVoucherMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateVoucherPayload) => createVoucher(request),
    onSuccess: () => {
      invalidateVouchers(queryClient);
    },
  });
}

export function useUpdateVoucherMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ voucherId, request }: { voucherId: number; request: UpdateVoucherPayload }) =>
      updateVoucher(voucherId, request),
    onSuccess: () => {
      invalidateVouchers(queryClient);
    },
  });
}

export function useUpdateVoucherStatusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      voucherId,
      request,
    }: {
      voucherId: number;
      request: UpdateVoucherStatusPayload;
    }) => updateVoucherStatus(voucherId, request),
    onSuccess: () => {
      invalidateVouchers(queryClient);
    },
  });
}
