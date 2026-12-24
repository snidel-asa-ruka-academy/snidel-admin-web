export type DiscountType = "PERCENT" | "FIXED" | "FREESHIP";

export interface Voucher {
  id: number;
  code: string;
  title: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  usageLimit?: number | null;
  usedCount: number;
  startsAt?: string | null;
  expiresAt?: string | null;
  active: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface CreateVoucherPayload {
  code: string;
  title: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  maxDiscount?: number | null;
  minOrderAmount: number;
  usageLimit?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
}

export type UpdateVoucherPayload = CreateVoucherPayload;

export interface UpdateVoucherStatusPayload {
  active: boolean;
}
