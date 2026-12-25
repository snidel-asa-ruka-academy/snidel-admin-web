export type RestockStatus = "WAITING" | "NOTIFIED";

export interface RestockSubscriptionItem {
  id: number;
  productId: number;
  variantId: number;
  productName: string;
  productSlug: string;
  sku: string;
  colorName: string | null;
  size: string | null;
  currentStock: number;
  email: string;
  status: RestockStatus;
  createdAt: string;
  notifiedAt: string | null;
}

export interface RestockSummaryItem {
  productId: number;
  variantId: number;
  productName: string;
  productSlug: string;
  sku: string;
  colorName: string | null;
  size: string | null;
  currentStock: number;
  waitingCount: number;
}

export type ReturnRequestType = "EXCHANGE_SIZE" | "RETURN_REFUND" | "DEFECT_REPORT";

export type ReturnRequestStatus = "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED";

export interface ReturnRequestItem {
  id: number;
  orderId: number;
  orderCode: string;
  orderItemId: number | null;
  productName: string;
  currentSize: string | null;
  requestedType: ReturnRequestType;
  requestedSize: string | null;
  reason: string;
  contactEmail: string | null;
  contactPhone: string | null;
  status: ReturnRequestStatus;
  adminNote: string | null;
  evidenceImageUrl?: string | null;
  requestedSizeInStock?: boolean | null;
  requestedSizeStockCount?: number | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface UpdateReturnStatusPayload {
  status: ReturnRequestStatus;
  adminNote?: string;
  restockReturnedItem?: boolean;
  processExchangeSwap?: boolean;
  refundReference?: string;
}

export interface UpdateReturnStatusInput extends UpdateReturnStatusPayload {
  id: number;
}
