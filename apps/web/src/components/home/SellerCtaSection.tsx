"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SellerCtaSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-gradient-to-r from-violet-700 to-violet-600 p-8 text-white shadow-lg sm:p-10 lg:flex-row lg:items-center"
      >
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Have pre-owned items ready for a new home?
          </h2>
          <p className="mt-2 text-sm text-violet-50/90 sm:text-base">
            Apply as a verified seller on Bechedaw.com, reach trusted buyers in your area, and get
            paid securely online.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/register?role=seller">
            <Button
              size="lg"
              variant="secondary"
              className="gap-2 bg-white text-violet-800 hover:bg-violet-50"
            >
              Start Selling Today
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/listings">
            <Button
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              Browse Marketplace
            </Button>
          </Link>
        </div>
      </motion.div>
    </section>
  );
}
