"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Armchair,
  BookOpen,
  Car,
  Gamepad2,
  LayoutGrid,
  Laptop,
  PackageSearch,
  RotateCcw,
  Shirt,
  Smartphone,
  WashingMachine,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";
import { asArray, getCategoryCount } from "@/lib/marketplace";
import type { Category } from "@/types";

const CATEGORY_ICONS: { keywords: string[]; icon: LucideIcon }[] = [
  { keywords: ["electronic", "gadget", "computer", "laptop"], icon: Laptop },
  { keywords: ["phone", "mobile", "smartphone"], icon: Smartphone },
  { keywords: ["furniture", "sofa", "decor", "home & living"], icon: Armchair },
  { keywords: ["vehicle", "car", "bike", "motor"], icon: Car },
  { keywords: ["book", "education", "textbook"], icon: BookOpen },
  { keywords: ["fashion", "cloth", "shoe", "watch"], icon: Shirt },
  { keywords: ["appliance", "kitchen", "fridge"], icon: WashingMachine },
  { keywords: ["game", "gaming", "toy", "sport"], icon: Gamepad2 },
];

function iconFor(category: Category): LucideIcon {
  const haystack = `${category.name} ${category.slug ?? ""}`.toLowerCase();
  return CATEGORY_ICONS.find(({ keywords }) => keywords.some((k) => haystack.includes(k)))?.icon ?? LayoutGrid;
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<unknown>("/api/categories")
      .then((res) => {
        if (active) setCategories(asArray<Category>(res.data));
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load categories.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Shop by Category</h1>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
          Every category is stocked by admin-verified community sellers.
        </p>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-2 p-5">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-destructive/40 bg-card px-6 py-16 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h2 className="text-lg font-semibold text-foreground">Couldn&apos;t load categories</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{error}</p>
          <Button onClick={() => setReloadKey((k) => k + 1)} className="mt-5 gap-2">
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
        </div>
      ) : categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
            <PackageSearch className="h-6 w-6" />
          </span>
          <h2 className="text-lg font-semibold text-foreground">No categories yet</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Categories will appear here as soon as admins publish them. Meanwhile, browse
            everything sellers have listed.
          </p>
          <Link href="/listings" className="mt-5">
            <Button variant="outline">Browse All Listings</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((category) => {
            const Icon = iconFor(category);
            const count = getCategoryCount(category);
            return (
              <Link
                key={category._id}
                href={`/categories/${category._id}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-accent via-muted to-accent/60">
                  {category.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={category.image}
                      alt={category.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center">
                      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-card text-primary shadow-sm transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="h-8 w-8" />
                      </span>
                    </span>
                  )}
                  {count !== null && (
                    <span className="absolute right-3 top-3 rounded-full bg-card/90 px-2.5 py-0.5 text-xs font-semibold text-foreground shadow-xs backdrop-blur">
                      {count} {count === 1 ? "listing" : "listings"}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-semibold text-foreground">{category.name}</h2>
                  <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">
                    {category.description ||
                      `Pre-owned ${category.name.toLowerCase()} from verified sellers near you.`}
                  </p>
                  <span className="mt-4 flex items-center gap-1.5 text-sm font-medium text-primary">
                    Shop {category.name}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
