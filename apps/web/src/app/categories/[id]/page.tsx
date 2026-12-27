"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertTriangle, ArrowLeft, LayoutGrid, PackageSearch, RotateCcw } from "lucide-react";
import { ListingCard, ListingCardSkeleton } from "@/components/listings/ListingCard";
import { Pagination } from "@/components/listings/Pagination";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/use-wishlist";
import { apiRequest } from "@/lib/api-client";
import { asArray, getCategoryCount } from "@/lib/marketplace";
import type { Category, Listing, PaginationMeta } from "@/types";

const PAGE_LIMIT = 12;

const matchesCategory = (category: Category, ref: string): boolean => {
  const needle = decodeURIComponent(ref).toLowerCase();
  return (
    category._id === ref ||
    category.slug?.toLowerCase() === needle ||
    category.name.toLowerCase() === needle
  );
};

export default function CategoryDetailsPage() {
  const params = useParams<{ id: string }>();
  const ref = params.id;
  const { wishlistIds, toggleWishlist, pendingWishlistId } = useWishlist();

  const [category, setCategory] = useState<Category | null>(null);
  const [categoryRef, setCategoryRef] = useState<string>(ref);
  const [listings, setListings] = useState<Listing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  /* Resolve the category: id lookup first, then slug/name match. */
  useEffect(() => {
    let active = true;
    apiRequest<Category>(`/api/categories/${encodeURIComponent(ref)}`)
      .then((res) => {
        if (!active) return;
        if (res.data?._id) {
          setCategory(res.data);
          setCategoryRef(res.data._id);
          return;
        }
        throw new Error("not found");
      })
      .catch(async () => {
        try {
          const res = await apiRequest<unknown>("/api/categories");
          if (!active) return;
          const match = asArray<Category>(res.data).find((c) => matchesCategory(c, ref));
          if (match) {
            setCategory(match);
            setCategoryRef(match._id);
          } else {
            // Unknown slug/name: still try filtering listings by the raw ref.
            setCategory(null);
            setCategoryRef(ref);
          }
        } catch {
          if (active) setCategoryRef(ref);
        }
      });
    return () => {
      active = false;
    };
  }, [ref, reloadKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<unknown>(
      `/api/listings?category=${encodeURIComponent(categoryRef)}&page=${page}&limit=${PAGE_LIMIT}&sort=newest`
    )
      .then((res) => {
        if (!active) return;
        setListings(asArray<Listing>(res.data));
        setMeta(res.meta ?? null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setListings([]);
        setError(err instanceof Error ? err.message : "Could not load listings for this category.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categoryRef, page, reloadKey]);

  const displayName = category?.name ?? decodeURIComponent(ref);
  const count = category ? getCategoryCount(category) : null;
  const total = meta?.total ?? listings.length;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/categories"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        All Categories
      </Link>

      {/* Category header */}
      <div className="relative mb-10 overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-accent/70 via-card to-card shadow-xs">
        {category?.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />
        )}
        <div className="relative flex flex-col gap-4 px-6 py-10 sm:px-10">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
            <LayoutGrid className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              {displayName}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              {category?.description ||
                `Verified pre-owned ${displayName.toLowerCase()} from trusted community sellers.`}
            </p>
            <p className="mt-3 text-sm font-medium text-primary" aria-live="polite">
              {loading
                ? "Loading listings…"
                : `${count ?? total} ${(count ?? total) === 1 ? "listing" : "listings"} available`}
            </p>
          </div>
          <div>
            <Link href={`/listings?category=${encodeURIComponent(categoryRef)}`}>
              <Button variant="outline" className="bg-card">
                Filter &amp; sort in Browse
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ListingCardSkeleton key={i} />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-destructive/40 bg-card px-6 py-16 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h2 className="text-lg font-semibold text-foreground">Couldn&apos;t load these listings</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{error}</p>
          <Button onClick={() => setReloadKey((k) => k + 1)} className="mt-5 gap-2">
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
        </div>
      ) : listings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
            <PackageSearch className="h-6 w-6" />
          </span>
          <h2 className="text-lg font-semibold text-foreground">
            No {displayName.toLowerCase()} listings yet
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Verified sellers haven&apos;t posted in this category yet. Check back soon — or be the
            first to sell here.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/listings">
              <Button variant="outline">Browse All Listings</Button>
            </Link>
            <Link href="/become-seller">
              <Button>Start Selling</Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {listings.map((listing) => (
              <ListingCard
                key={listing._id}
                listing={listing}
                isWishlisted={wishlistIds.has(listing._id)}
                onToggleWishlist={(id) => void toggleWishlist(id)}
                wishlistPending={pendingWishlistId === listing._id}
              />
            ))}
          </div>
          <Pagination page={page} totalPages={meta?.totalPages ?? 1} onPageChange={setPage} />
        </>
      )}
    </main>
  );
}
