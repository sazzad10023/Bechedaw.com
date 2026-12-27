"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-accent/40 via-background to-background">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
        {/* Left Copy & CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="lg:col-span-7"
        >
          <Badge variant="accent" className="mb-4 gap-1.5 px-3 py-1 text-xs">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Community Marketplace
          </Badge>

          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Buy &amp; Sell Pre-Owned Goods with{" "}
            <span className="text-primary">Real Trust</span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Bechedaw.com replaces chaotic social-media buy-and-sell groups with verified sellers,
            admin-moderated listings, secure online payments, and an AI shopping assistant to help
            you find great second-hand deals faster.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link href="/register?role=seller">
              <Button size="lg" className="gap-2 rounded-xl shadow-sm">
                Start Selling
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/listings">
              <Button size="lg" variant="outline" className="rounded-xl bg-card">
                Explore Listings
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              Admin-Verified Sellers
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              Protected Checkout
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              AI Shopping Assistant
            </span>
          </div>
        </motion.div>

        {/* Right Visual Showcase */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
          className="lg:col-span-5"
        >
          <div className="relative rounded-2xl border border-border bg-card p-5 shadow-lg sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-primary">
                  <Tag className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-foreground">Marketplace Highlights</p>
                  <p className="text-xs text-muted-foreground">Moderated &amp; verified daily</p>
                </div>
              </div>
              <Badge variant="default">Live</Badge>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/40 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-foreground">Verified Seller Approval</p>
                  <p className="text-xs text-muted-foreground">Every seller reviewed before listing</p>
                </div>
                <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/80 bg-muted/40 p-3.5">
                <div>
                  <p className="text-sm font-semibold text-foreground">Smart AI Discovery</p>
                  <p className="text-xs text-muted-foreground">
                    &ldquo;Used iPhone under 30,000 BDT in Dhaka&rdquo;
                  </p>
                </div>
                <Sparkles className="h-5 w-5 shrink-0 text-primary" />
              </div>

              <div className="grid grid-cols-3 gap-2.5 pt-1 text-center">
                <div className="rounded-lg bg-accent/60 p-3">
                  <p className="text-base font-bold text-foreground">100%</p>
                  <p className="text-[11px] text-muted-foreground">Moderated</p>
                </div>
                <div className="rounded-lg bg-accent/60 p-3">
                  <p className="text-base font-bold text-foreground">3 Roles</p>
                  <p className="text-[11px] text-muted-foreground">Strict RBAC</p>
                </div>
                <div className="rounded-lg bg-accent/60 p-3">
                  <p className="text-base font-bold text-foreground">Verified</p>
                  <p className="text-[11px] text-muted-foreground">Payments</p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
