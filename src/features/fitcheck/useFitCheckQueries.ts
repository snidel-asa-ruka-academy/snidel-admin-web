"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAdminFitCheckRooms } from "./fitCheckApi";

const AUTO_REFRESH_INTERVAL_MS = 60_000;
const FIT_CHECK_QUERY_KEY = ["admin", "fit-check"] as const;

export function useAdminFitCheckRoomsQuery(paused = false) {
  return useQuery({
    queryKey: FIT_CHECK_QUERY_KEY,
    queryFn: fetchAdminFitCheckRooms,
    refetchInterval: paused ? false : AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}
