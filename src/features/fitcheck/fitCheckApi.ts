import { apiRequest } from "@/lib/apiClient";
import type { AdminFitCheckRoom } from "./types";

export function fetchAdminFitCheckRooms(): Promise<AdminFitCheckRoom[]> {
  return apiRequest<AdminFitCheckRoom[]>("/api/v1/admin/fit-check");
}
