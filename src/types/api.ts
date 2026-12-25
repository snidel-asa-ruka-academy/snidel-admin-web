export type UserRole = "CUSTOMER" | "STAFF" | "CSKH" | "MERCHANDISER" | "ADMIN";

export type UserStatus = "ACTIVE" | "LOCKED";

export type CatalogStatus = "ACTIVE" | "HIDDEN";

export type EditLabel = "ASA_EDIT" | "RUKA_EDIT" | "DUO_EDIT";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SHIPPING"
  | "COMPLETED"
  | "CANCELLED"
  | "REJECTED"
  | "DELIVERY_FAILED";

export type PaymentMethod = "COD" | "SEPAY";

export type PaymentStatus =
  | "UNPAID"
  | "PARTIALLY_PAID"
  | "PAID"
  | "FAILED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export type OrderType = "STANDARD" | "GIFT" | "PREORDER" | "BOPIS";

export type FulfillmentGroup = "READY" | "PREORDER";

export type PaymentTransactionType = "PAYMENT" | "REFUND";

export type PaymentTransactionStatus =
  | "INITIATED"
  | "PENDING"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED"
  | "AMOUNT_MISMATCH";

export type ShipmentStatus =
  | "CREATED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "FAILED"
  | "RETURNED";

export type ActorType = "CUSTOMER" | "STAFF" | "ADMIN" | "SYSTEM" | "PAYMENT";

export interface AuthSyncRequest {
  fullName?: string;
  phone?: string;
}

export interface UserProfile {
  id: number;
  firebaseUid: string;
  email: string;
  fullName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface StaffLoginRequest {
  email: string;
  password: string;
  totpCode?: string;
}

export interface StaffLoginResponse {
  accessToken: string;
  expiresAt: string;
  user: UserProfile;
}

export interface AdminCreateUserRequest {
  email: string;
  fullName: string;
  phone?: string | null;
  password: string;
  role: "STAFF" | "CSKH" | "MERCHANDISER" | "ADMIN";
}

export interface AdminUpdateUserRequest {
  role?: UserRole;
  status?: UserStatus;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  displayOrder: number;
  status: CatalogStatus;
}

export interface UpsertCategoryRequest {
  name: string;
  slug: string;
  description?: string | null;
  displayOrder?: number;
  status?: CatalogStatus;
}

export interface ProductImage {
  id: number;
  colorName?: string | null;
  imageUrl: string;
  altText?: string | null;
  isPrimary: boolean;
  displayOrder: number;
}

export interface AddProductImageRequest {
  colorName?: string | null;
  imageUrl: string;
  altText?: string | null;
  isPrimary?: boolean;
  displayOrder?: number;
}

export interface UpdateProductImageRequest {
  colorName?: string | null;
  altText?: string | null;
  displayOrder?: number;
  isPrimary?: boolean;
}

export interface MediaUploadResponse {
  imageUrl: string;
  publicId: string;
}

export type StockMovementReason =
  | "ORDER_PLACED"
  | "ORDER_CANCELLED"
  | "ORDER_RETURNED"
  | "GIFT_CLAIMED"
  | "ADMIN_ADJUSTMENT";

export interface StockMovement {
  id: number;
  variantId: number;
  delta: number;
  beforeStock: number;
  afterStock: number;
  reasonType: StockMovementReason;
  referenceCode?: string | null;
  actorType: string;
  actorUserId?: number | null;
  note?: string | null;
  createdAt: string;
}

export interface ProductVariant {
  id: number;
  sku: string;
  colorName: string;
  colorHex?: string | null;
  size: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  reservedStock?: number;
  status: CatalogStatus;
}

export interface UpsertVariantRequest {
  sku: string;
  colorName: string;
  colorHex?: string | null;
  size: string;
  price: number;
  compareAtPrice?: number | null;
  stock: number;
  status?: CatalogStatus;
}

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  categoryName: string;
  editionCode?: string | null;
  editLabel?: string | null;
  basePrice: number;
  primaryImageUrl?: string | null;
  inStock: boolean;
  totalStock?: number;
  status: CatalogStatus;
  isPreorder?: boolean;
  preorderReleaseAt?: string | null;
  preorderDepositPercent?: number | null;
}

export interface ProductDetail {
  id: number;
  name: string;
  slug: string;
  category: Category;
  editionCode?: string | null;
  editLabel?: string | null;
  description?: string | null;
  stylingNote?: string | null;
  basePrice: number;
  status: CatalogStatus;
  variants: ProductVariant[];
  images: ProductImage[];
  isPreorder?: boolean;
  preorderReleaseAt?: string | null;
  preorderDepositPercent?: number | null;
}

export interface UpsertProductRequest {
  categoryId: number;
  name: string;
  slug: string;
  editionCode?: "1023" | "1201" | null;
  editLabel?: EditLabel | null;
  description?: string | null;
  stylingNote?: string | null;
  basePrice: number;
  status?: CatalogStatus;
  isPreorder?: boolean;
  preorderReleaseAt?: string | null;
  preorderDepositPercent?: number | null;
}

export interface OrderItem {
  id: number;
  productId: number;
  variantId: number;
  productName: string;
  sku: string;
  colorName: string;
  size: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  fulfillmentGroup?: FulfillmentGroup;
}

export interface OrderStatusHistoryItem {
  fromStatus?: OrderStatus | null;
  toStatus: OrderStatus;
  actorType: ActorType;
  reason?: string | null;
  createdAt: string;
}

export interface Shipment {
  id: number;
  carrier: string;
  trackingCode?: string | null;
  status: ShipmentStatus;
  shippingFeeActual: number;
  codAmount: number;
  codCollectedAt?: string | null;
  codRemittedAt?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  createdAt: string;
}

export interface Order {
  orderCode: string;
  status: OrderStatus;
  orderType?: OrderType;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentExpiresAt?: string | null;
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  totalAmount: number;
  depositAmount?: number;
  remainingAmount?: number;
  balanceDueAt?: string | null;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string | null;
  cancelReason?: string | null;
  cancelledBy?: ActorType | null;
  items: OrderItem[];
  shipments?: Shipment[];
  statusHistory?: OrderStatusHistoryItem[];
  createdAt: string;
}

export interface OrderSummary {
  orderCode: string;
  status: OrderStatus;
  orderType?: OrderType;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  depositAmount?: number;
  remainingAmount?: number;
  balanceDueAt?: string | null;
  itemCount: number;
  createdAt: string;
}

export interface PaymentSession {
  provider: PaymentMethod;
  requiresRedirect: boolean;
  checkoutUrl?: string | null;
  formFields?: Record<string, string> | null;
}

export interface TransitionOrderStatusRequest {
  targetStatus: OrderStatus;
  reason?: string | null;
  restock?: boolean;
}

export interface UpsertShipmentRequest {
  carrier: string;
  trackingCode?: string | null;
  shippingFeeActual?: number;
  codAmount?: number;
}

export interface UpdateShipmentRequest {
  trackingCode?: string | null;
  status?: ShipmentStatus;
  codCollectedAt?: string | null;
  codRemittedAt?: string | null;
}

export interface RefundOrderRequest {
  amount: number;
  reason: string;
  providerTransactionId?: string | null;
}

export interface RefundResponse {
  transactionId: number;
  orderCode: string;
  type: PaymentTransactionType;
  status: PaymentTransactionStatus;
  amount: number;
  orderPaymentStatus: PaymentStatus;
  refundReason: string;
  createdAt: string;
}

export interface TopSellingProduct {
  productId: number;
  productName: string;
  unitsSold: number;
  revenue: number;
}

export interface AdminStatsOverview {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  topProducts: TopSellingProduct[];
}
