import type {
  ActorType,
  CatalogStatus,
  EditLabel,
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
  ShipmentStatus,
  UserRole,
  UserStatus,
} from "@/types/api";

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const dateTimeVnFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateVnFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatVnd(amount: number): string {
  if (!Number.isFinite(amount)) {
    return vndFormatter.format(0);
  }
  return vndFormatter.format(amount);
}

export function formatDateTimeVN(isoUtc?: string | null): string {
  if (!isoUtc) return "—";
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeVnFormatter.format(date);
}

export function formatDateVN(isoUtc?: string | null): string {
  if (!isoUtc) return "—";
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return "—";
  return dateVnFormatter.format(date);
}

const STORE_ASSET_ORIGIN = (
  process.env.NEXT_PUBLIC_STORE_ASSET_URL || "https://snidel-store-web.vercel.app"
).replace(/\/+$/, "");

export function resolveProductImageUrl(url?: string | null): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return `${STORE_ASSET_ORIGIN}${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch {
    return null;
  }
  return null;
}

export function slugifyVi(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
  REJECTED: "Từ chối",
  DELIVERY_FAILED: "Giao thất bại",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: "Chưa thanh toán",
  PARTIALLY_PAID: "Đã đặt cọc",
  PAID: "Đã thanh toán",
  FAILED: "Thanh toán lỗi",
  PARTIALLY_REFUNDED: "Hoàn một phần",
  REFUNDED: "Đã hoàn tiền",
};

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
  STANDARD: "Tiêu chuẩn",
  GIFT: "QUÀ TẶNG",
  PREORDER: "PRE-ORDER",
  BOPIS: "BOPIS",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: "COD (Thu hộ)",
  SEPAY: "SePay QR",
};

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  CREATED: "Mới tạo vận đơn",
  IN_TRANSIT: "Đang vận chuyển",
  DELIVERED: "Đã giao hàng",
  FAILED: "Giao thất bại",
  RETURNED: "Đã hoàn kho",
};

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Quản trị viên",
  STAFF: "Nhân viên (Full)",
  CSKH: "Chăm sóc khách hàng",
  MERCHANDISER: "Merchandiser",
  CUSTOMER: "Khách hàng",
};

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "Hoạt động",
  LOCKED: "Đã khóa",
};

export const CATALOG_STATUS_LABELS: Record<CatalogStatus, string> = {
  ACTIVE: "Đang hiển thị",
  HIDDEN: "Đang ẩn",
};

export const EDIT_LABEL_TEXT: Record<EditLabel, string> = {
  ASA_EDIT: "ASA's Edit",
  RUKA_EDIT: "RUKA's Edit",
  DUO_EDIT: "ASA × RUKA Duo",
};

export const ACTOR_TYPE_LABELS: Record<ActorType, string> = {
  CUSTOMER: "Khách hàng",
  STAFF: "Nhân viên",
  ADMIN: "Quản trị viên",
  SYSTEM: "Hệ thống",
  PAYMENT: "Cổng thanh toán",
};
