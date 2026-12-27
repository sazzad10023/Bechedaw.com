import type { ListingCondition, ListingStatus, SellerStatus, UserRole } from "@bechedaw/contracts";

export type {
  ApiResponse,
  HealthCheckResponse,
  ListingCondition,
  ListingStatus,
  OrderStatus,
  PaginationMeta,
  PaymentStatus,
  SellerStatus,
  UserRole,
} from "@bechedaw/contracts";

export interface NavbarUser {
  id: string;
  name: string;
  email: string;
  profileImage?: string | null;
  role: UserRole;
  sellerStatus?: SellerStatus | null;
}

export interface HomeListing {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  category: string;
  condition: ListingCondition;
  location: string;
  status?: ListingStatus;
}

export interface HomeTestimonial {
  _id: string;
  reviewerName: string;
  reviewerImage?: string | null;
  rating: number;
  comment: string;
  listingTitle?: string;
}
