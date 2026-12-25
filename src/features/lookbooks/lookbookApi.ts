import { apiRequest } from "@/lib/apiClient";
import type { AdminLookbook, UpdateLookbookVisibilityPayload } from "./types";

export function fetchAdminLookbooks(): Promise<AdminLookbook[]> {
  return apiRequest<AdminLookbook[]>("/api/v1/admin/lookbooks");
}

export function updateLookbookVisibility(id: number, isPublic: boolean): Promise<AdminLookbook> {
  const payload: UpdateLookbookVisibilityPayload = { isPublic };
  return apiRequest<AdminLookbook>(`/api/v1/admin/lookbooks/${id}/visibility`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteLookbook(id: number): Promise<void> {
  return apiRequest<void>(`/api/v1/admin/lookbooks/${id}`, {
    method: "DELETE",
  });
}
