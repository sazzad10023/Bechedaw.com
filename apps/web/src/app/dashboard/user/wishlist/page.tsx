"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Eye, Heart, MapPin, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import type { UserRole } from "@/types";

interface WishlistListing {
  _id: string;
  title: string;
  price: number;
  images?: string[];
  condition?: string;
  location?: string;
  status?: string;
  category?: string;
}

type WishlistPayload =
  | WishlistListing[]
  | {
      wishlist?: Array<WishlistListing | { listingId?: WishlistListing | string }>;
      items?: WishlistListing[];
      listings?: WishlistListing[];
    };

function normalizeWishlist(payload: WishlistPayload | undefined): {
  listings: WishlistListing[];
  unresolvedIds: string[];
} {
  const raw: unknown[] = Array.isArray(payload)
    ? payload
    : (payload?.wishlist ?? payload?.items ?? payload?.listings ?? []);
  const listings: WishlistListing[] = [];
  const unresolvedIds: string[] = [];
  for (const entry of raw) {
    if (typeof entry === "string") {
      unresolvedIds.push(entry);
      continue;
    }
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    // Entries may be the listing itself or a wrapper { listingId: {...} | "id" }.
    const wrapped = record.listingId ?? record.listing;
    if (typeof wrapped === "string") {
      unresolvedIds.push(wrapped);
      continue;
    }
    const listing =
      wrapped && typeof wrapped === "object"
        ? (wrapped as WishlistListing)
        : (entry as WishlistListing);
    if (listing._id && listing.title) listings.push(listing);
    else if (listing._id) unresolvedIds.push(listing._id);
  }
  return { listings, unresolvedIds };
}

function WishlistContent() {
  const { data: session } = useSession();
  const role: UserRole =
    (session?.user as { role?: UserRole } | undefined)?.role === "seller" ? "seller" : "user";

  const [listings, setListings] = useState<WishlistListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [removeTarget, setRemoveTarget] = useState<WishlistListing | null>(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await apiRequest<WishlistPayload>("/api/users/me/wishlist");
        const { listings: resolved, unresolvedIds } = normalizeWishlist(res.data);
        // If the API returns bare ids, hydrate each listing individually.
        const hydrated = await Promise.all(
          unresolvedIds.map(async (id) => {
            try {
              const detail = await apiRequest<WishlistListing>(`/api/listings/${id}`);
              return detail.data ?? null;
            } catch {
              return null;
            }
          })
        );
        if (active) {
          setListings([
            ...resolved,
            ...hydrated.filter((item): item is WishlistListing => Boolean(item?._id)),
          ]);
        }
      } catch (error) {
        if (active) {
          toast.error(error instanceof Error ? error.message : "Failed to load wishlist");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    try {
      await apiRequest(`/api/users/me/wishlist/${removeTarget._id}`, { method: "DELETE" });
      setListings((prev) => prev.filter((item) => item._id !== removeTarget._id));
      toast.success("Removed from wishlist");
      setRemoveTarget(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove from wishlist");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <DashboardShell
      role={role}
      title="My Wishlist"
      subtitle="Listings you saved to buy later."
    >
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <Heart className="mb-3 h-10 w-10 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Your wishlist is empty</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Save listings you like and they will show up here for quick access.
          </p>
          <Link href="/listings" className="mt-4">
            <Button>Browse Listings</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => (
            <article
              key={listing._id}
              className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs"
            >
              <div className="relative h-44 bg-muted">
                {listing.images?.[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={listing.images[0]}
                    alt={listing.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground">
                    <Heart className="h-8 w-8" />
                  </div>
                )}
                {listing.condition && (
                  <Badge variant="secondary" className="absolute left-2 top-2 capitalize">
                    {listing.condition.replace(/-/g, " ")}
                  </Badge>
                )}
                {listing.status && listing.status !== "approved" && listing.status !== "active" && (
                  <Badge variant="outline" className="absolute right-2 top-2 capitalize">
                    {listing.status}
                  </Badge>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h2 className="line-clamp-2 text-sm font-semibold text-foreground">
                  {listing.title}
                </h2>
                {listing.location && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    {listing.location}
                  </p>
                )}
                <p className="mt-2 text-base font-bold text-primary">
                  {formatCurrency(listing.price ?? 0)}
                </p>

                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  <Link href={`/checkout/${listing._id}`} className="flex-1">
                    <Button size="sm" className="w-full gap-1.5">
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Buy Now
                    </Button>
                  </Link>
                  <Link href={`/listings/${listing._id}`}>
                    <Button size="sm" variant="outline" className="gap-1.5">
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setRemoveTarget(listing)}
                    aria-label={`Remove ${listing.title} from wishlist`}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={removeTarget !== null}
        title="Remove from wishlist?"
        description={
          removeTarget
            ? `"${removeTarget.title}" will be removed from your wishlist.`
            : ""
        }
        confirmLabel="Remove"
        loading={removing}
        onConfirm={() => void handleRemove()}
        onCancel={() => setRemoveTarget(null)}
      />
    </DashboardShell>
  );
}

export default function WishlistPage() {
  // Sellers (including pending/rejected) can also buy, so no approved-seller gate here.
  return (
    <AuthGuard allowedRoles={["user", "seller"]}>
      <WishlistContent />
    </AuthGuard>
  );
}
