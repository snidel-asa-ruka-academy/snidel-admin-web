export type GiftStatus =
  | "PENDING_PAYMENT"
  | "PAID_PENDING_CLAIM"
  | "PENDING_CLAIM"
  | "CLAIMED"
  | "EXPIRED";

export type GiftPaymentStatus = "UNPAID" | "PAID" | "REFUNDED" | "EXPIRED";

export interface AdminGift {
  id: number;
  giftToken: string;
  status: GiftStatus;
  senderName: string;
  productSlug: string;
  productTitle: string;
  recipientName: string | null;
  selectedColor: string | null;
  selectedSize: string | null;
  createdAt: string;
  claimedAt: string | null;
  cardTheme: string;
  paymentStatus: GiftPaymentStatus;
  orderCode: string | null;
  scheduledSendAt: string | null;
  expiresAt: string | null;
}
