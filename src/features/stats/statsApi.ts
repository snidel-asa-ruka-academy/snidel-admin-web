import { apiRequest } from "@/lib/apiClient";
import type { AdminStatsOverview } from "@/types/api";

export function getStatsOverview(from?: string, to?: string): Promise<AdminStatsOverview> {
  return apiRequest<AdminStatsOverview>("/api/v1/admin/stats/overview", {
    query: { from, to },
  });
}
