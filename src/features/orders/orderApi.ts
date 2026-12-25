import { apiRequest } from "@/lib/apiClient";
import type {
  Order,
  OrderStatus,
  OrderSummary,
  PaymentSession,
  PaymentStatus,
  RefundOrderRequest,
  RefundResponse,
  Shipment,
  TransitionOrderStatusRequest,
  UpdateShipmentRequest,
  UpsertShipmentRequest,
} from "@/types/api";
import type { PageResponse } from "@/types/pagination";

export interface ListAdminOrdersParams {
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  page: number;
  size: number;
}

export function listAdminOrders(params: ListAdminOrdersParams): Promise<PageResponse<OrderSummary>> {
  return apiRequest<PageResponse<OrderSummary>>("/api/v1/admin/orders", {
    query: {
      status: params.status,
      paymentStatus: params.paymentStatus,
      page: params.page,
      size: params.size,
    },
  });
}

export function getOrderDetail(orderCode: string): Promise<Order> {
  return apiRequest<Order>(`/api/v1/orders/${encodeURIComponent(orderCode)}`);
}

export function transitionOrderStatus(
  orderCode: string,
  request: TransitionOrderStatusRequest,
): Promise<Order> {
  return apiRequest<Order>(`/api/v1/admin/orders/${encodeURIComponent(orderCode)}/status`, {
    method: "PATCH",
    body: request,
  });
}

export function createShipment(orderCode: string, request: UpsertShipmentRequest): Promise<Shipment> {
  return apiRequest<Shipment>(`/api/v1/admin/orders/${encodeURIComponent(orderCode)}/shipments`, {
    method: "POST",
    body: request,
  });
}

export function updateShipment(shipmentId: number, request: UpdateShipmentRequest): Promise<Shipment> {
  return apiRequest<Shipment>(`/api/v1/admin/shipments/${shipmentId}`, {
    method: "PATCH",
    body: request,
  });
}

export function refundOrder(orderCode: string, request: RefundOrderRequest): Promise<RefundResponse> {
  return apiRequest<RefundResponse>(`/api/v1/admin/orders/${encodeURIComponent(orderCode)}/refund`, {
    method: "POST",
    body: request,
  });
}

export function requestPreorderBalance(orderCode: string): Promise<PaymentSession> {
  return apiRequest<PaymentSession>(
    `/api/v1/admin/orders/${encodeURIComponent(orderCode)}/preorder/request-balance`,
    { method: "POST" },
  );
}
