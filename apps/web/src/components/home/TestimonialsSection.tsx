"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Quote, Star } from "lucide-react";
import { API_BASE_URL } from "@/constants/app";
import type { ApiResponse, HomeTestimonial } from "@/types";

export function TestimonialsSection() {
  const [testimonials, setTestimonials] = useState<HomeTestimonial[]>([]);

  useEffect(() => {
    let active = true;

    const fetchTestimonials = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/reviews/featured`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = (await res.json()) as ApiResponse<HomeTestimonial[]>;
        if (active && Array.isArray(json.data)) {
          setTestimonials(json.data);
        }
      } catch {
        // Gracefully skip if testimonials are unavailable
      }
    };

    void fetchTestimonials();
    return () => {
      active = false;
    };
  }, []);

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto mb-10 max-w-2xl text-center">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          What Our Community Says
        </h2>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Verified feedback from buyers who completed orders on Bechedaw.com.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((item, index) => (
          <motion.article
            key={item._id}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: index * 0.06 }}
            className="flex h-full flex-col rounded-xl border border-border bg-card p-6 shadow-xs"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: 5 }).map((_, starIndex) => (
                  <Star
                    key={starIndex}
                    className={`h-4 w-4 ${
                      starIndex < item.rating ? "fill-amber-400 text-amber-400" : "text-muted"
                    }`}
                  />
                ))}
              </div>
              <Quote className="h-4 w-4 text-primary/50" />
            </div>

            <p className="mb-4 flex-1 text-sm leading-relaxed text-muted-foreground">
              &ldquo;{item.comment}&rdquo;
            </p>

            <div className="border-t border-border/70 pt-3">
              <p className="text-sm font-semibold text-foreground">{item.reviewerName}</p>
              {item.listingTitle && (
                <p className="truncate text-xs text-muted-foreground">
                  Purchased: {item.listingTitle}
                </p>
              )}
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
