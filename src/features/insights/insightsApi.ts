import { apiRequest } from "@/lib/apiClient";
import type { MerchandisingInsights } from "./types";

export function fetchMerchandisingInsights(): Promise<MerchandisingInsights> {
  return apiRequest<MerchandisingInsights>("/api/v1/admin/insights/merchandising");
}
