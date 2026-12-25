import { getApiBaseUrl, apiRequest } from "@/lib/apiClient";
import type { QueryClient } from "@tanstack/react-query";

export type AdminNotificationType =
  | "NEW_ORDER"
  | "PAYMENT_PAID"
  | "ORDER_UPDATED"
  | "GIFT_CLAIMED"
  | "NEW_RETURN";

export interface AdminNotificationEvent {
  type: AdminNotificationType;
  orderCode?: string | null;
  referenceCode?: string | null;
  title: string;
  message: string;
  timestamp?: string | null;
}

export interface AdminRealtimeTicket {
  ticket: string;
  expiresAt: string;
}

export interface AdminRealtimeToast {
  id: string;
  type: AdminNotificationType;
  title: string;
  message: string;
  orderCode?: string | null;
}

export function requestAdminRealtimeTicket(): Promise<AdminRealtimeTicket> {
  return apiRequest<AdminRealtimeTicket>("/api/v1/admin/realtime/ticket", { method: "POST" });
}

export function buildAdminRealtimeStreamUrl(ticket: string): string {
  return `${getApiBaseUrl()}/api/v1/admin/realtime/stream?ticket=${encodeURIComponent(ticket)}`;
}

const QUERY_KEYS_BY_TYPE: Record<AdminNotificationType, readonly string[]> = {
  NEW_ORDER: ["orders", "stats"],
  PAYMENT_PAID: ["orders", "stats", "gifts"],
  ORDER_UPDATED: ["orders"],
  GIFT_CLAIMED: ["gifts", "orders"],
  NEW_RETURN: ["returns"],
};

export function invalidateQueriesForNotification(
  queryClient: QueryClient,
  type: AdminNotificationType,
  orderCode?: string | null,
): void {
  const keys = QUERY_KEYS_BY_TYPE[type] ?? [];
  for (const key of keys) {
    if (key === "orders") {
      void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
      if (orderCode) {
        void queryClient.invalidateQueries({ queryKey: ["admin", "order", orderCode] });
      } else {
        void queryClient.invalidateQueries({ queryKey: ["admin", "order"] });
      }
    } else {
      void queryClient.invalidateQueries({ queryKey: ["admin", key] });
    }
  }
}
