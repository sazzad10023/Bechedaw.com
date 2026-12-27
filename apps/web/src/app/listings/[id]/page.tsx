"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Star,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { ListingCard } from "@/components/listings/ListingCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useWishlist } from "@/hooks/use-wishlist";
import { ApiError, apiRequest } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import {
  asArray,
  conditionLabel,
  formatDate,
  formatPrice,
  getCategoryName,
  getCategoryRef,
  getSeller,
  getSellerName,
  getSellerRating,
} from "@/lib/marketplace";
import { cn } from "@/lib/utils";
import type { Listing } from "@/types";

function DetailsSkeleton() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Skeleton className="h-5 w-32" />
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div>
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <div className="mt-3 flex gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-24 rounded-xl" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-9 w-44" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      </div>
    </main>
  );
}

export default function ListingDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();
  const { wishlistIds, toggleWishlist, pendingWishlistId } = useWishlist();

  const [listing, setListing] = useState<Listing | null>(null);
  const [related, setRelated] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setNotFound(false);
    setActiveImage(0);
    apiRequest<Listing>(`/api/listings/${id}`)
      .then((res) => {
        if (!active) return;
        if (!res.data) {
          setNotFound(true);
          return;
        }
        setListing(res.data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 404) setNotFound(true);
        else setError(err instanceof Error ? err.message : "Could not load this listing.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

  /* Related listings from the same category (best effort). */
  useEffect(() => {
    if (!listing) return;
    const categoryRef = getCategoryRef(listing);
    if (!categoryRef) return;
    let active = true;
    apiRequest<unknown>(
      `/api/listings?category=${encodeURIComponent(categoryRef)}&limit=5&sort=newest`
    )
      .then((res) => {
        if (active) {
          setRelated(asArray<Listing>(res.data).filter((item) => item._id !== listing._id).slice(0, 4));
        }
      })
      .catch(() => {
        if (active) setRelated([]);
      });
    return () => {
      active = false;
    };
  }, [listing]);

  if (loading) return <DetailsSkeleton />;

  if (notFound || (!listing && !error)) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-primary">
          <Package className="h-7 w-7" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Listing not found</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          This item may have been sold, removed by an admin, or the link is incorrect. Plenty of
          other verified deals are waiting.
        </p>
        <Link href="/listings" className="mt-6">
          <Button className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Browse all listings
          </Button>
        </Link>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="h-7 w-7" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Couldn&apos;t load this listing</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => setReloadKey((k) => k + 1)} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
          <Link href="/listings">
            <Button variant="outline">Browse listings</Button>
          </Link>
        </div>
      </main>
    );
  }

  const images = listing.images?.length ? listing.images : [];
  const seller = getSeller(listing);
  const sellerRating = getSellerRating(seller);
  const reviewCount = seller?.totalReviews ?? seller?.reviewCount;
  const postedOn = formatDate(listing.createdAt);
  const isSold = listing.status === "sold";
  const wishlisted = wishlistIds.has(listing._id);

  const handleBuyNow = () => {
    if (isSold) return;
    if (!sessionPending && !session?.user) {
      toast.info("Please log in to complete your purchase.");
      router.push(`/login?callbackUrl=${encodeURIComponent(`/checkout/${listing._id}`)}`);
      return;
    }
    router.push(`/checkout/${listing._id}`);
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/listings" className="flex items-center gap-1 font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" />
          Browse Listings
        </Link>
        <span aria-hidden="true">/</span>
        <span>{getCategoryName(listing)}</span>
        <span aria-hidden="true">/</span>
        <span className="max-w-[16rem] truncate text-foreground sm:max-w-md">{listing.title}</span>
      </nav>

      <div className="grid items-start gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-muted shadow-xs">
            {images[activeImage] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={images[activeImage]}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                <Package className="h-16 w-16" />
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
              <Badge variant="accent" className="shadow-xs">
                {conditionLabel(listing.condition)}
              </Badge>
              {listing.isFeatured && <Badge className="shadow-xs">Featured</Badge>}
              {isSold && (
                <Badge variant="destructive" className="shadow-xs">
                  Sold
                </Badge>
              )}
            </div>
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={() => setActiveImage((i) => (i - 1 + images.length) % images.length)}
                  className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={() => setActiveImage((i) => (i + 1) % images.length)}
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow-sm transition-colors hover:bg-card"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-foreground/70 px-2.5 py-0.5 text-xs font-medium text-background">
                  {activeImage + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((src, index) => (
                <button
                  key={`${src}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                  aria-current={index === activeImage}
                  className={cn(
                    "h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-colors",
                    index === activeImage ? "border-primary" : "border-border hover:border-primary/50"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="flex items-center gap-1 font-medium text-primary">
              <Tag className="h-4 w-4" />
              {getCategoryName(listing)}
            </span>
            <Badge variant="outline">{conditionLabel(listing.condition)}</Badge>
            {listing.status && listing.status !== "approved" && (
              <Badge variant={isSold ? "destructive" : "secondary"} className="capitalize">
                {listing.status}
              </Badge>
            )}
          </div>

          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">{listing.title}</h1>
          <p className="mt-3 text-3xl font-extrabold text-primary">{formatPrice(listing.price)}</p>

          <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-primary" />
              {listing.location}
            </span>
            {typeof listing.views === "number" && (
              <span className="flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-primary" />
                {listing.views} views
              </span>
            )}
            {postedOn && (
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-primary" />
                Posted {postedOn}
              </span>
            )}
          </dl>

          <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">Description</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {listing.description || "The seller hasn't added a description for this item."}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              size="lg"
              onClick={handleBuyNow}
              disabled={isSold}
              className="h-12 flex-1 gap-2 rounded-xl text-base shadow-sm"
            >
              <ShoppingCart className="h-5 w-5" />
              {isSold ? "Already Sold" : "Buy Now"}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => void toggleWishlist(listing._id)}
              disabled={pendingWishlistId === listing._id}
              aria-pressed={wishlisted}
              className={cn(
                "h-12 gap-2 rounded-xl bg-card text-base",
                wishlisted && "border-destructive/50 text-destructive hover:text-destructive"
              )}
            >
              {pendingWishlistId === listing._id ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Heart className={cn("h-5 w-5", wishlisted && "fill-destructive text-destructive")} />
              )}
              {wishlisted ? "Wishlisted" : "Add to Wishlist"}
            </Button>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            Secure checkout via Stripe. Your payment is verified before the order is confirmed.
          </p>

          {/* Seller */}
          <div className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-xs">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-foreground">Seller</h2>
            <div className="mt-3 flex items-center gap-3.5">
              {seller?.profileImage || seller?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={seller.profileImage || seller.image || ""}
                  alt={getSellerName(seller)}
                  className="h-12 w-12 rounded-full object-cover ring-2 ring-primary/20"
                />
              ) : (
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground">
                  {getSellerName(seller).trim().charAt(0).toUpperCase() || "S"}
                </span>
              )}
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <span className="truncate">{getSellerName(seller)}</span>
                  <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified seller" />
                </p>
                {sellerRating !== null ? (
                  <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="font-medium text-foreground">{sellerRating.toFixed(1)}</span>
                    {typeof reviewCount === "number" && (
                      <span>({reviewCount} {reviewCount === 1 ? "review" : "reviews"})</span>
                    )}
                  </p>
                ) : (
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Admin-verified community seller
                  </p>
                )}
                {seller?.location && (
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    {seller.location}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Related Listings</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                More {getCategoryName(listing).toLowerCase()} from verified sellers.
              </p>
            </div>
            <Link
              href={`/listings?category=${encodeURIComponent(getCategoryRef(listing) ?? "")}`}
              className="shrink-0 text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ListingCard
                key={item._id}
                listing={item}
                isWishlisted={wishlistIds.has(item._id)}
                onToggleWishlist={(listingId) => void toggleWishlist(listingId)}
                wishlistPending={pendingWishlistId === item._id}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
