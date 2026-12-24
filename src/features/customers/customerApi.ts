import { apiRequest } from "@/lib/apiClient";
import type { AdminCustomer } from "./types";

export function fetchAdminCustomers(search?: string): Promise<AdminCustomer[]> {
  return apiRequest<AdminCustomer[]>("/api/v1/admin/customers", {
    query: { search },
  });
}
