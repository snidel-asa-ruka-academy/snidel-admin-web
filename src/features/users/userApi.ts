import { apiRequest } from "@/lib/apiClient";
import type {
  AdminCreateUserRequest,
  AdminUpdateUserRequest,
  UserProfile,
  UserRole,
  UserStatus,
} from "@/types/api";
import type { PageResponse } from "@/types/pagination";

export interface ListAdminUsersParams {
  role?: UserRole;
  status?: UserStatus;
  page: number;
  size: number;
}

export function listAdminUsers(params: ListAdminUsersParams): Promise<PageResponse<UserProfile>> {
  return apiRequest<PageResponse<UserProfile>>("/api/v1/admin/users", {
    query: {
      role: params.role,
      status: params.status,
      page: params.page,
      size: params.size,
    },
  });
}

export function createAdminUser(request: AdminCreateUserRequest): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/admin/users", {
    method: "POST",
    body: request,
  });
}

export function updateAdminUser(userId: number, request: AdminUpdateUserRequest): Promise<UserProfile> {
  return apiRequest<UserProfile>(`/api/v1/admin/users/${userId}`, {
    method: "PATCH",
    body: request,
  });
}
