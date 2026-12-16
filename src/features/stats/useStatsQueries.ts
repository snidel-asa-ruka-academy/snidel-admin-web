"use client";

import { useQuery } from "@tanstack/react-query";
import { getStatsOverview } from "./statsApi";

export function useStatsOverviewQuery(from?: string, to?: string, enabled = true) {
  return useQuery({
    queryKey: ["admin", "stats", "overview", from ?? null, to ?? null],
    queryFn: () => getStatsOverview(from, to),
    enabled,
  });
}
