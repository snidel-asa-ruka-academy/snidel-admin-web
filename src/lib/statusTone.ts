import type {
  CatalogStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShipmentStatus,
  UserRole,
  UserStatus,
} from "@/types/api";
import type { BadgeTone } from "@/components/ui/Badge";

export function orderStatusTone(status: OrderStatus): BadgeTone {
  switch (status) {
    case "COMPLETED":
      return "success";
    case "PENDING":
      return "warning";
    case "CONFIRMED":
    case "SHIPPING":
      return "info";
    case "CANCELLED":
    case "REJECTED":
    case "DELIVERY_FAILED":
      return "danger";
  }
}

export function paymentStatusTone(status: PaymentStatus): BadgeTone {
  switch (status) {
    case "PAID":
      return "success";
    case "UNPAID":
    case "PARTIALLY_REFUNDED":
      return "warning";
    case "FAILED":
      return "danger";
    case "REFUNDED":
      return "neutral";
  }
}

export function shipmentStatusTone(status: ShipmentStatus): BadgeTone {
  switch (status) {
    case "DELIVERED":
      return "success";
    case "IN_TRANSIT":
      return "info";
    case "FAILED":
      return "danger";
    case "CREATED":
    case "RETURNED":
      return "neutral";
  }
}

export function paymentMethodTone(method: PaymentMethod): BadgeTone {
  return method === "SEPAY" ? "info" : "neutral";
}

export function userRoleTone(role: UserRole): BadgeTone {
  switch (role) {
    case "ADMIN":
      return "success";
    case "STAFF":
      return "info";
    case "CUSTOMER":
      return "neutral";
  }
}

export function userStatusTone(status: UserStatus): BadgeTone {
  return status === "ACTIVE" ? "success" : "danger";
}

export function catalogStatusTone(status: CatalogStatus): BadgeTone {
  return status === "ACTIVE" ? "success" : "neutral";
}
