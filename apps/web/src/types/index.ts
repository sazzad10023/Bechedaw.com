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

/* ------------------------------------------------------------------ */
/* Public marketplace types (API may populate refs or return raw ids)  */
/* ------------------------------------------------------------------ */

export interface Category {
  _id: string;
  name: string;
  slug?: string;
  description?: string;
  image?: string | null;
  icon?: string | null;
  /** Listing count, under whichever key the API provides it. */
  listingCount?: number;
  count?: number;
  totalListings?: number;
  listingsCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ListingSeller {
  _id?: string;
  id?: string;
  name?: string;
  businessName?: string;
  email?: string;
  profileImage?: string | null;
  image?: string | null;
  rating?: number;
  averageRating?: number;
  totalReviews?: number;
  reviewCount?: number;
  sellerStatus?: SellerStatus | string;
  location?: string;
  createdAt?: string;
}

export interface Listing {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  /** Populated category object, a raw category id, or absent. */
  categoryId?: Category | string | null;
  /** Some endpoints also expose a plain category name. */
  category?: string | Category | null;
  condition: ListingCondition;
  location: string;
  /** Populated seller object or a raw seller id. */
  sellerId?: ListingSeller | string | null;
  seller?: ListingSeller | null;
  status?: ListingStatus | string;
  isFeatured?: boolean;
  views?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Order {
  _id: string;
  listingId?: Listing | string | null;
  buyerId?: string;
  sellerId?: ListingSeller | string | null;
  amount?: number;
  totalAmount?: number;
  price?: number;
  status?: string;
  paymentStatus?: string;
  shippingAddress?: string;
  createdAt?: string;
}

export type ListingSort = "newest" | "price-asc" | "price-desc" | "popular";
