"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, PackageOpen } from "lucide-react";
import { ListingCard, ListingCardSkeleton } from "@/components/listings/ListingCard";
import { Button } from "@/components/ui/button";
import { API_BASE_URL } from "@/constants/app";
import type { ApiResponse, HomeListing } from "@/types";

export function FeaturedListingsSection() {
  const [listings, setListings] = useState<HomeListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchFeaturedListings = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/listings?featured=true&limit=6`, {
          cache: "no-store",
        });
        if (!res.ok) {
          if (active) setListings([]);
          return;
        }
        const json = (await res.json()) as ApiResponse<HomeListing[]>;
        if (active) {
          setListings(Array.isArray(json.data) ? json.data : []);
        }
      } catch {
        if (active) setListings([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchFeaturedListings();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Featured Listings
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            Hand-picked, admin-approved pre-owned products from verified community sellers.
          </p>
        </div>
        <Link href="/listings" className="shrink-0">
          <Button variant="ghost" className="gap-1.5 text-primary hover:bg-accent">
            View all listings
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <ListingCardSkeleton key={index} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
            <PackageOpen className="h-6 w-6" />
          </span>
          <h3 className="text-lg font-semibold text-foreground">No featured listings yet</h3>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Approved featured items from verified sellers will appear here once published.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/listings">
              <Button variant="outline">Browse All Listings</Button>
            </Link>
            <Link href="/register?role=seller">
              <Button>Start Selling</Button>
            </Link>
          </div>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4 }}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {listings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </motion.div>
      )}
    </section>
  );
}
