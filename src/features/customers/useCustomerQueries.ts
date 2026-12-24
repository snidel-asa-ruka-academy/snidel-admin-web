"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchAdminCustomers } from "./customerApi";

const AUTO_REFRESH_INTERVAL_MS = 60_000;

export function useAdminCustomersQuery(search?: string) {
  const trimmedSearch = search?.trim() ?? "";
  return useQuery({
    queryKey: ["admin", "customers", trimmedSearch],
    queryFn: () => fetchAdminCustomers(trimmedSearch || undefined),
    refetchInterval: AUTO_REFRESH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}
