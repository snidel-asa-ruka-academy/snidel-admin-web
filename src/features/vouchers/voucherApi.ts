import { apiRequest } from "@/lib/apiClient";
import type {
  CreateVoucherPayload,
  UpdateVoucherPayload,
  UpdateVoucherStatusPayload,
  Voucher,
} from "./types";

export function listAdminVouchers(): Promise<Voucher[]> {
  return apiRequest<Voucher[]>("/api/v1/admin/vouchers");
}

export function createVoucher(request: CreateVoucherPayload): Promise<Voucher> {
  return apiRequest<Voucher>("/api/v1/admin/vouchers", {
    method: "POST",
    body: request,
  });
}

export function updateVoucher(voucherId: number, request: UpdateVoucherPayload): Promise<Voucher> {
  return apiRequest<Voucher>(`/api/v1/admin/vouchers/${voucherId}`, {
    method: "PUT",
    body: request,
  });
}

export function updateVoucherStatus(
  voucherId: number,
  request: UpdateVoucherStatusPayload,
): Promise<Voucher> {
  return apiRequest<Voucher>(`/api/v1/admin/vouchers/${voucherId}/status`, {
    method: "PATCH",
    body: request,
  });
}
