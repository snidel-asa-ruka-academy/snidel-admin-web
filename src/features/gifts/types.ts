export type GiftStatus = "PENDING_CLAIM" | "CLAIMED";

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
}
