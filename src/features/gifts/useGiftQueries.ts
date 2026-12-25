"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAdminGifts } from "./giftApi";

const AUTO_REFRESH_INTERVAL_MS = 60_000;
const GIFTS_QUERY_KEY = ["admin", "gifts"] as const;

export function useAdminGiftsQuery(paused = false) {
  return useQuery({
    queryKey: GIFTS_QUERY_KEY,
    queryFn: () => fetchAdminGifts(),
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}
