"use client";

import Link from "next/link";
import { ArrowRight, Eye, Heart, Loader2, MapPin, Package, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { conditionLabel, formatPrice, getCategoryName } from "@/lib/marketplace";
import { cn } from "@/lib/utils";
import type { HomeListing, Listing } from "@/types";

interface ListingCardProps {
  listing: Listing | HomeListing;
  /** When provided, a wishlist heart is shown on the image. */
  isWishlisted?: boolean;
  onToggleWishlist?: (listingId: string) => void;
  wishlistPending?: boolean;
}

export function ListingCard({
  listing,
  isWishlisted,
  onToggleWishlist,
  wishlistPending,
}: ListingCardProps) {
  const imageUrl = listing.images?.[0];
  const full = listing as Listing;
  const categoryName = getCategoryName(full);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        <Link href={`/listings/${listing._id}`} aria-label={listing.title} className="block h-full">
          {imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={listing.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <Package className="h-10 w-10" />
            </div>
          )}
        </Link>
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <Badge variant="accent" className="shadow-xs">
            {conditionLabel(listing.condition)}
          </Badge>
          {full.isFeatured && (
            <Badge className="gap-1 shadow-xs">
              <Sparkles className="h-3 w-3" />
              Featured
            </Badge>
          )}
          {full.status === "sold" && (
            <Badge variant="destructive" className="shadow-xs">
              Sold
            </Badge>
          )}
        </div>
        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(listing._id)}
            disabled={wishlistPending}
            aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={Boolean(isWishlisted)}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-card/90 text-muted-foreground shadow-sm backdrop-blur transition-colors hover:text-destructive disabled:opacity-60"
          >
            {wishlistPending ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <Heart
                className={cn("h-4.5 w-4.5", isWishlisted && "fill-destructive text-destructive")}
              />
            )}
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="truncate text-xs font-medium text-primary">{categoryName}</span>
          <span className="shrink-0 text-base font-bold text-foreground">
            {formatPrice(listing.price)}
          </span>
        </div>

        <h3 className="mb-1.5 line-clamp-1 text-base font-semibold text-card-foreground">
          <Link href={`/listings/${listing._id}`} className="hover:text-primary">
            {listing.title}
          </Link>
        </h3>

        <p className="mb-4 line-clamp-2 flex-1 text-sm text-muted-foreground">
          {listing.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border/70 pt-3">
          <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
            <span className="flex min-w-0 items-center gap-1">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">{listing.location}</span>
            </span>
            {typeof full.views === "number" && (
              <span className="hidden shrink-0 items-center gap-1 sm:flex">
                <Eye className="h-3.5 w-3.5" />
                {full.views}
              </span>
            )}
          </span>
          <Link href={`/listings/${listing._id}`} className="shrink-0">
            <Button size="sm" variant="outline" className="gap-1.5 hover:border-primary hover:text-primary">
              View Details
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card">
      <Skeleton className="aspect-[4/3] w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-5 w-24" />
        </div>
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="mt-auto flex items-center justify-between border-t border-border/70 pt-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-28" />
        </div>
      </div>
    </div>
  );
}
