import { apiRequest } from "@/lib/apiClient";
import { saveStaffSession } from "@/lib/staffSession";
import type { StaffLoginRequest, StaffLoginResponse, UserProfile } from "@/types/api";

export async function loginStaff(payload: StaffLoginRequest): Promise<UserProfile> {
  const response = await apiRequest<StaffLoginResponse>("/api/v1/staff/auth/login", {
    method: "POST",
    body: payload,
    auth: false,
  });
  saveStaffSession({
    accessToken: response.accessToken,
    expiresAt: response.expiresAt,
  });
  return response.user;
}

export function fetchMe(): Promise<UserProfile> {
  return apiRequest<UserProfile>("/api/v1/me");
}
