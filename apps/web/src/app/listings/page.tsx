"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, PackageSearch, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { ListingCard, ListingCardSkeleton } from "@/components/listings/ListingCard";
import { Pagination } from "@/components/listings/Pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useWishlist } from "@/hooks/use-wishlist";
import { apiRequest } from "@/lib/api-client";
import { asArray, CONDITION_OPTIONS } from "@/lib/marketplace";
import { cn } from "@/lib/utils";
import type { Category, Listing, ListingSort, PaginationMeta } from "@/types";

const PAGE_LIMIT = 12;

const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "popular", label: "Most popular" },
];

const selectClassName =
  "flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";

interface AppliedFilters {
  search: string;
  category: string;
  condition: string;
  location: string;
  minPrice: string;
  maxPrice: string;
  sort: ListingSort;
}

function BrowseListingsContent() {
  const searchParams = useSearchParams();
  const { wishlistIds, toggleWishlist, pendingWishlistId } = useWishlist();

  const initial = useMemo<AppliedFilters & { page: number }>(() => {
    const sortParam = searchParams.get("sort");
    return {
      // Navbar historically used ?q=; canonical param is ?search=
      search: searchParams.get("search") ?? searchParams.get("q") ?? "",
      category: searchParams.get("category") ?? "",
      condition: searchParams.get("condition") ?? "",
      location: searchParams.get("location") ?? "",
      minPrice: searchParams.get("minPrice") ?? "",
      maxPrice: searchParams.get("maxPrice") ?? "",
      sort: SORT_OPTIONS.some((o) => o.value === sortParam) ? (sortParam as ListingSort) : "newest",
      page: Math.max(1, Number(searchParams.get("page")) || 1),
    };
    // Only the first render's params seed the filters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [searchInput, setSearchInput] = useState(initial.search);
  const [locationInput, setLocationInput] = useState(initial.location);
  const [minPriceInput, setMinPriceInput] = useState(initial.minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(initial.maxPrice);
  const [filters, setFilters] = useState<AppliedFilters>(initial);
  const [page, setPage] = useState(initial.page);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);

  /* Debounce free-text / price inputs into the applied filters. */
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (
          prev.search === searchInput.trim() &&
          prev.location === locationInput.trim() &&
          prev.minPrice === minPriceInput.trim() &&
          prev.maxPrice === maxPriceInput.trim()
        ) {
          return prev;
        }
        setPage(1);
        return {
          ...prev,
          search: searchInput.trim(),
          location: locationInput.trim(),
          minPrice: minPriceInput.trim(),
          maxPrice: maxPriceInput.trim(),
        };
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [searchInput, locationInput, minPriceInput, maxPriceInput]);

  /* Load filter categories; map a name/slug category param to its id. */
  useEffect(() => {
    let active = true;
    apiRequest<unknown>("/api/categories")
      .then((res) => {
        if (!active) return;
        const list = asArray<Category>(res.data);
        setCategories(list);
        setFilters((prev) => {
          if (!prev.category || list.some((c) => c._id === prev.category)) return prev;
          const match = list.find(
            (c) =>
              c.name.toLowerCase() === prev.category.toLowerCase() ||
              c.slug?.toLowerCase() === prev.category.toLowerCase()
          );
          return match ? { ...prev, category: match._id } : prev;
        });
      })
      .catch(() => {
        // Category filter simply stays empty if the endpoint is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  const priceError =
    filters.minPrice &&
    filters.maxPrice &&
    Number(filters.minPrice) > Number(filters.maxPrice)
      ? "Minimum price cannot be higher than maximum price."
      : null;

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.search) params.set("search", filters.search);
    if (filters.category) params.set("category", filters.category);
    if (filters.condition) params.set("condition", filters.condition);
    if (filters.location) params.set("location", filters.location);
    if (filters.minPrice && !priceError) params.set("minPrice", filters.minPrice);
    if (filters.maxPrice && !priceError) params.set("maxPrice", filters.maxPrice);
    params.set("sort", filters.sort);
    params.set("page", String(page));
    params.set("limit", String(PAGE_LIMIT));
    return params.toString();
  }, [filters, page, priceError]);

  /* Keep the URL shareable without triggering a Next navigation. */
  useEffect(() => {
    const params = new URLSearchParams(queryString);
    params.delete("limit");
    if (params.get("sort") === "newest") params.delete("sort");
    if (params.get("page") === "1") params.delete("page");
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `/listings?${qs}` : "/listings");
  }, [queryString]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<unknown>(`/api/listings?${queryString}`)
      .then((res) => {
        if (!active) return;
        setListings(asArray<Listing>(res.data));
        setMeta(res.meta ?? null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setListings([]);
        setMeta(null);
        setError(err instanceof Error ? err.message : "Could not load listings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [queryString, reloadKey]);

  const updateFilter = useCallback(<K extends keyof AppliedFilters>(key: K, value: AppliedFilters[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setSearchInput("");
    setLocationInput("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setFilters({ search: "", category: "", condition: "", location: "", minPrice: "", maxPrice: "", sort: "newest" });
    setPage(1);
  }, []);

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.condition || filters.location ||
      filters.minPrice || filters.maxPrice || filters.sort !== "newest"
  );

  const handlePageChange = (next: number) => {
    setPage(next);
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const total = meta?.total ?? listings.length;
  const totalPages = meta?.totalPages ?? 1;

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Browse Listings</h1>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
          Verified pre-owned goods from community sellers across Bangladesh.
        </p>
      </div>

      {/* Search + sort bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          role="search"
          className="relative flex-1"
          onSubmit={(e) => {
            e.preventDefault();
            setFilters((prev) => ({ ...prev, search: searchInput.trim() }));
            setPage(1);
          }}
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title or description — e.g. iPhone, sofa, textbook…"
            aria-label="Search listings"
            className="h-11 rounded-xl bg-card pl-9 shadow-xs"
          />
        </form>
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => setFiltersOpen((prev) => !prev)}
            aria-expanded={filtersOpen}
            className="h-11 gap-2 bg-card lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </Button>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden sm:inline">Sort</span>
            <select
              value={filters.sort}
              onChange={(e) => updateFilter("sort", e.target.value as ListingSort)}
              aria-label="Sort listings"
              className={cn(selectClassName, "h-11 w-auto rounded-xl bg-card shadow-xs")}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[260px_1fr]">
        {/* Filters */}
        <aside
          className={cn(
            "rounded-2xl border border-border bg-card p-5 shadow-xs lg:sticky lg:top-24 lg:block",
            filtersOpen ? "block" : "hidden"
          )}
          aria-label="Listing filters"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <SlidersHorizontal className="h-4 w-4 text-primary" />
              Filters
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Clear all
              </button>
            )}
          </div>

          <div className="space-y-5">
            <div>
              <label htmlFor="filter-category" className="mb-1.5 block text-sm font-medium text-foreground">
                Category
              </label>
              <select
                id="filter-category"
                value={filters.category}
                onChange={(e) => updateFilter("category", e.target.value)}
                className={selectClassName}
              >
                <option value="">All categories</option>
                {filters.category && !categories.some((c) => c._id === filters.category) && (
                  <option value={filters.category}>{filters.category}</option>
                )}
                {categories.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-medium text-foreground">Price range (BDT)</span>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={minPriceInput}
                  onChange={(e) => setMinPriceInput(e.target.value)}
                  placeholder="Min"
                  aria-label="Minimum price"
                />
                <span className="text-muted-foreground">–</span>
                <Input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={maxPriceInput}
                  onChange={(e) => setMaxPriceInput(e.target.value)}
                  placeholder="Max"
                  aria-label="Maximum price"
                />
              </div>
              {priceError && <p className="mt-1.5 text-xs text-destructive">{priceError}</p>}
            </div>

            <div>
              <label htmlFor="filter-condition" className="mb-1.5 block text-sm font-medium text-foreground">
                Condition
              </label>
              <select
                id="filter-condition"
                value={filters.condition}
                onChange={(e) => updateFilter("condition", e.target.value)}
                className={selectClassName}
              >
                <option value="">Any condition</option>
                {CONDITION_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-location" className="mb-1.5 block text-sm font-medium text-foreground">
                Location
              </label>
              <Input
                id="filter-location"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="e.g. Dhaka, Chattogram…"
              />
            </div>
          </div>
        </aside>

        {/* Results */}
        <div ref={resultsRef} className="scroll-mt-24">
          <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
            {loading
              ? "Searching verified listings…"
              : error
                ? "Something went wrong"
                : `${total} ${total === 1 ? "listing" : "listings"} found${filters.search ? ` for “${filters.search}”` : ""}`}
          </p>

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-destructive/40 bg-card px-6 py-16 text-center">
              <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangle className="h-6 w-6" />
              </span>
              <h2 className="text-lg font-semibold text-foreground">Couldn&apos;t load listings</h2>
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
              <h2 className="text-lg font-semibold text-foreground">No listings match your search</h2>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Try different keywords, widen your price range, or clear the filters to see
                everything verified sellers have posted.
              </p>
              {hasActiveFilters && (
                <Button variant="outline" onClick={clearFilters} className="mt-5 gap-2">
                  <RotateCcw className="h-4 w-4" />
                  Clear all filters
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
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
              <Pagination page={page} totalPages={totalPages} onPageChange={handlePageChange} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default function ListingsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="mt-3 h-5 w-80 max-w-full" />
          <Skeleton className="mt-8 h-11 w-full rounded-xl" />
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <ListingCardSkeleton key={i} />
            ))}
          </div>
        </main>
      }
    >
      <BrowseListingsContent />
    </Suspense>
  );
}
