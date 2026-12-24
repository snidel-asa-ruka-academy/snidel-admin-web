"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchMerchandisingInsights } from "./insightsApi";

export function useMerchandisingInsightsQuery() {
  return useQuery({
    queryKey: ["admin", "insights", "merchandising"],
    queryFn: fetchMerchandisingInsights,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });
}
