import type { Category, Listing, ListingCondition, ListingSeller } from "@/types";

export const CONDITION_LABELS: Record<ListingCondition, string> = {
  new: "New",
  "like-new": "Like New",
  used: "Used",
  refurbished: "Refurbished",
};

export const CONDITION_OPTIONS: { value: ListingCondition; label: string }[] = [
  { value: "new", label: "New" },
  { value: "like-new", label: "Like New" },
  { value: "used", label: "Used" },
  { value: "refurbished", label: "Refurbished" },
];

export function conditionLabel(condition?: string | null): string {
  if (!condition) return "Used";
  return CONDITION_LABELS[condition as ListingCondition] ?? condition;
}

export function formatPrice(price: number | undefined | null): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number(price) || 0);
}

/** Category display name whether categoryId/category is populated, an id, or a name. */
export function getCategoryName(
  listing: Pick<Listing, "categoryId" | "category"> | { category?: unknown; categoryId?: unknown }
): string {
  const { categoryId, category } = listing as Listing;
  if (categoryId && typeof categoryId === "object" && categoryId.name) return categoryId.name;
  if (category && typeof category === "object" && category.name) return category.name;
  if (typeof category === "string" && category.trim()) return category;
  return "General";
}

/** Category id (or name fallback) usable as the `category` query param. */
export function getCategoryRef(listing: Pick<Listing, "categoryId" | "category">): string | null {
  const { categoryId, category } = listing;
  if (categoryId && typeof categoryId === "object" && categoryId._id) return categoryId._id;
  if (typeof categoryId === "string" && categoryId) return categoryId;
  if (category && typeof category === "object" && category._id) return category._id;
  if (typeof category === "string" && category.trim()) return category;
  return null;
}

export function getSeller(listing: Pick<Listing, "sellerId" | "seller">): ListingSeller | null {
  if (listing.seller && typeof listing.seller === "object") return listing.seller;
  if (listing.sellerId && typeof listing.sellerId === "object") return listing.sellerId;
  return null;
}

export function getSellerName(seller: ListingSeller | null): string {
  return seller?.businessName || seller?.name || "Verified Seller";
}

export function getSellerRating(seller: ListingSeller | null): number | null {
  const rating = seller?.averageRating ?? seller?.rating;
  return typeof rating === "number" && rating > 0 ? rating : null;
}

export function getCategoryCount(category: Category): number | null {
  const count =
    category.listingCount ?? category.count ?? category.totalListings ?? category.listingsCount;
  return typeof count === "number" ? count : null;
}

/**
 * Normalise list payloads: the API contract is `data: [...]`, but tolerate
 * `data: { listings|categories|items|wishlist: [...] }` shapes too.
 */
export function asArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["listings", "categories", "items", "wishlist", "results", "data"]) {
      if (Array.isArray(record[key])) return record[key] as T[];
    }
  }
  return [];
}

/** Extract listing ids from a wishlist payload of ids, listings, or wrappers. */
export function wishlistIds(data: unknown): string[] {
  return asArray<unknown>(data)
    .map((entry) => {
      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object") {
        const record = entry as Record<string, unknown>;
        const listing = record.listingId ?? record.listing;
        if (typeof listing === "string") return listing;
        if (listing && typeof listing === "object") {
          return String((listing as Record<string, unknown>)._id ?? "");
        }
        return String(record._id ?? record.id ?? "");
      }
      return "";
    })
    .filter(Boolean);
}

export function formatDate(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-BD", { year: "numeric", month: "short", day: "numeric" });
}
