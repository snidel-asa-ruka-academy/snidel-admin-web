import type { UserStatus } from "@/types/api";

export interface AdminCustomer {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  status: UserStatus;
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: string | null;
  createdAt: string;
}
