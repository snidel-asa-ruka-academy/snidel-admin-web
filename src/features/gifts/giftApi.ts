import { apiRequest } from "@/lib/apiClient";
import type { AdminGift, GiftStatus } from "./types";

export function fetchAdminGifts(status?: GiftStatus): Promise<AdminGift[]> {
  return apiRequest<AdminGift[]>("/api/v1/admin/gifts", {
    query: { status },
  });
}
