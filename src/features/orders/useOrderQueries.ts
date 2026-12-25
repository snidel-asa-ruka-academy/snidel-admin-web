"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  OrderStatus,
  OrderSummary,
  PaymentStatus,
  RefundOrderRequest,
  TransitionOrderStatusRequest,
  UpdateShipmentRequest,
  UpsertShipmentRequest,
} from "@/types/api";
import {
  createShipment,
  getOrderDetail,
  listAdminOrders,
  refundOrder,
  requestPreorderBalance,
  transitionOrderStatus,
  updateShipment,
} from "./orderApi";

export interface AdminOrdersFilter {
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  page: number;
  size: number;
}

export function useAdminOrdersQuery(filter: AdminOrdersFilter, enabled = true) {
  return useQuery({
    queryKey: [
      "admin",
      "orders",
      filter.status ?? null,
      filter.paymentStatus ?? null,
      filter.page,
      filter.size,
    ],
    queryFn: () =>
      listAdminOrders({
        status: filter.status,
        paymentStatus: filter.paymentStatus,
        page: filter.page,
        size: filter.size,
      }),
    enabled,
  });
}

const REFUND_QUEUE_STATUSES: OrderStatus[] = ["CANCELLED", "REJECTED", "DELIVERY_FAILED"];
const REFUND_QUEUE_PAYMENT_STATUSES: PaymentStatus[] = ["PAID", "PARTIALLY_REFUNDED"];

export function useRefundQueueQuery(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "orders", "refund-queue"],
    queryFn: async (): Promise<OrderSummary[]> => {
      const pages = await Promise.all(
        REFUND_QUEUE_STATUSES.flatMap((status) =>
          REFUND_QUEUE_PAYMENT_STATUSES.map((paymentStatus) =>
            listAdminOrders({ status, paymentStatus, page: 0, size: 50 }),
          ),
        ),
      );
      const merged = new Map<string, OrderSummary>();
      for (const page of pages) {
        for (const item of page.items) {
          merged.set(item.orderCode, item);
        }
      }
      return Array.from(merged.values()).sort(
        (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
      );
    },
    enabled,
  });
}

export function useOrderDetailQuery(
  orderCode: string,
  enabled = true,
  refetchInterval?: number | false,
) {
  return useQuery({
    queryKey: ["admin", "order", orderCode],
    queryFn: () => getOrderDetail(orderCode),
    enabled: enabled && Boolean(orderCode),
    ...(refetchInterval !== undefined ? { refetchInterval } : {}),
  });
}

function useInvalidateOrderRelated(orderCode: string) {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "order", orderCode] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "orders"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
  };
}

export function useTransitionOrderStatusMutation(orderCode: string) {
  const invalidate = useInvalidateOrderRelated(orderCode);
  return useMutation({
    mutationFn: (request: TransitionOrderStatusRequest) => transitionOrderStatus(orderCode, request),
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useCreateShipmentMutation(orderCode: string) {
  const invalidate = useInvalidateOrderRelated(orderCode);
  return useMutation({
    mutationFn: (request: UpsertShipmentRequest) => createShipment(orderCode, request),
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useUpdateShipmentMutation(orderCode: string) {
  const invalidate = useInvalidateOrderRelated(orderCode);
  return useMutation({
    mutationFn: ({ shipmentId, request }: { shipmentId: number; request: UpdateShipmentRequest }) =>
      updateShipment(shipmentId, request),
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useRefundOrderMutation(orderCode: string) {
  const invalidate = useInvalidateOrderRelated(orderCode);
  return useMutation({
    mutationFn: (request: RefundOrderRequest) => refundOrder(orderCode, request),
    onSuccess: () => {
      invalidate();
    },
  });
}

export function useRequestPreorderBalanceMutation(orderCode: string) {
  const invalidate = useInvalidateOrderRelated(orderCode);
  return useMutation({
    mutationFn: () => requestPreorderBalance(orderCode),
    onSuccess: () => {
      invalidate();
    },
  });
}
