import { apiRequest } from "@/lib/apiClient";

export interface FunnelSegmentStats {
  sessionsCount: number;
  addToCartSessions: number;
  checkoutSessions: number;
  paidSessions: number;
  addToCartRate: number;
  checkoutRate: number;
  paidConversionRate: number;
  attributedRevenue: number;
}

export interface FunnelToolBreakdown {
  toolEvent: string;
  sessionsCount: number;
  paidSessions: number;
  paidConversionRate: number;
}

export interface FunnelAnalytics {
  days: number;
  aiAssisted: FunnelSegmentStats;
  baseline: FunnelSegmentStats;
  toolBreakdown: FunnelToolBreakdown[];
}

export function fetchFunnelAnalytics(days = 30): Promise<FunnelAnalytics> {
  return apiRequest<FunnelAnalytics>(`/api/v1/admin/analytics/funnel?days=${days}`);
}

export interface DispatchShipmentResponse {
  shipmentId: number;
  orderCode: string;
  carrier: string;
  trackingCode: string;
  sandbox: boolean;
  message: string;
  codAmount: number;
  dispatchedAt: string;
}

export function dispatchOrderShipment(orderCode: string): Promise<DispatchShipmentResponse> {
  return apiRequest<DispatchShipmentResponse>(
    `/api/v1/admin/orders/${encodeURIComponent(orderCode)}/shipments/dispatch`,
    { method: "POST" },
  );
}
