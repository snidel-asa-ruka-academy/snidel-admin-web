import { apiRequest } from "@/lib/apiClient";
import type {
  RestockStatus,
  RestockSubscriptionItem,
  RestockSummaryItem,
  ReturnRequestItem,
  ReturnRequestStatus,
  UpdateReturnStatusPayload,
} from "./types";

export function fetchAdminRestockList(status?: RestockStatus): Promise<RestockSubscriptionItem[]> {
  return apiRequest<RestockSubscriptionItem[]>("/api/v1/admin/restock-subscriptions", {
    query: { status },
  });
}

export function fetchAdminRestockSummary(): Promise<RestockSummaryItem[]> {
  return apiRequest<RestockSummaryItem[]>("/api/v1/admin/restock-subscriptions/summary");
}

export function notifyRestockSubscription(id: number): Promise<void> {
  return apiRequest<void>(`/api/v1/admin/restock-subscriptions/${id}/notify`, {
    method: "PATCH",
  });
}

export function notifyRestockVariant(variantId: number): Promise<void> {
  return apiRequest<void>(`/api/v1/admin/restock-subscriptions/notify-variant/${variantId}`, {
    method: "POST",
  });
}

export function fetchAdminReturns(status?: ReturnRequestStatus): Promise<ReturnRequestItem[]> {
  return apiRequest<ReturnRequestItem[]>("/api/v1/admin/returns", {
    query: { status },
  });
}

export function updateAdminReturnStatus(
  id: number,
  status: ReturnRequestStatus,
  adminNote?: string,
): Promise<ReturnRequestItem> {
  const payload: UpdateReturnStatusPayload = { status };
  if (adminNote !== undefined && adminNote.trim() !== "") {
    payload.adminNote = adminNote.trim();
  }
  return apiRequest<ReturnRequestItem>(`/api/v1/admin/returns/${id}/status`, {
    method: "PATCH",
    body: payload,
  });
}
