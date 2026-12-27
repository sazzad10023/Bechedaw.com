export type UserRole = "admin" | "user" | "seller";

export type SellerStatus = "pending" | "approved" | "rejected";

export type ListingCondition = "new" | "like-new" | "used" | "refurbished";

export type ListingStatus = "pending" | "approved" | "rejected" | "sold";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus = "unpaid" | "paid" | "failed" | "refunded";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ErrorSource {
  path: string | number;
  message: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  meta?: PaginationMeta;
  errorSources?: ErrorSource[];
}

export interface HealthCheckResponse {
  status: "ok" | "degraded";
  service: string;
  database: "connected" | "disconnected";
  timestamp: string;
  uptime: number;
}
