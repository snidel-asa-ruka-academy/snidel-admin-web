import { apiRequest } from "@/lib/apiClient";

export interface AdminLoyaltyOverview {
  tier: string;
  tierDisplayName: string;
  lifetimeSpend: number;
  pointsBalance: number;
  storeCreditBalance: number;
  pointsMultiplier: number;
  earlyAccessHours: number;
  freeShipping: boolean;
}

export function fetchCustomerLoyalty(userId: number): Promise<AdminLoyaltyOverview> {
  return apiRequest<AdminLoyaltyOverview>(`/api/v1/admin/customers/${userId}/loyalty`);
}

export function adjustCustomerStoreCredit(
  userId: number,
  payload: { amountDelta: number; note: string },
): Promise<AdminLoyaltyOverview> {
  return apiRequest<AdminLoyaltyOverview>(
    `/api/v1/admin/customers/${userId}/store-credit/adjust`,
    { method: "POST", body: payload },
  );
}
