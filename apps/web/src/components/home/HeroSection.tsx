"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=2000&q=80";

const highlights = [
  {
    icon: ShieldCheck,
    title: "Verified Seller Approval",
    text: "Every seller reviewed before listing",
  },
  {
    icon: Sparkles,
    title: "Smart AI Discovery",
    text: "“Used iPhone under 30,000 BDT in Dhaka”",
  },
  {
    icon: Tag,
    title: "Moderated Listings",
    text: "Admin-approved deals, updated daily",
  },
];

const stats = [
  { value: "100%", label: "Moderated" },
  { value: "3 Roles", label: "Strict RBAC" },
  { value: "Verified", label: "Payments" },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden border-b border-border/70">
      {/* Banner image */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={HERO_IMAGE}
        alt="People shopping for pre-owned goods at a marketplace"
        className="absolute inset-0 h-full w-full object-cover"
      />
      {/* Readability overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-28">
        {/* Copy over the banner image */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="lg:col-span-7"
        >
          <span className="mb-5 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-white backdrop-blur-md">
            <ShieldCheck className="h-3.5 w-3.5" />
            Verified Community Marketplace
          </span>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
            Buy &amp; Sell Pre-Owned Goods with{" "}
            <span className="bg-gradient-to-r from-fuchsia-300 to-violet-200 bg-clip-text text-transparent">
              Real Trust
            </span>
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 drop-shadow sm:text-lg">
            Bechedaw.com replaces chaotic social-media buy-and-sell groups with verified sellers,
            admin-moderated listings, secure online payments, and an AI shopping assistant to help
            you find great second-hand deals faster.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link href="/register?role=seller">
              <Button size="lg" className="gap-2 rounded-xl shadow-lg shadow-black/30">
                Start Selling
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/listings">
              <Button
                size="lg"
                variant="outline"
                className="rounded-xl border-white/40 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 hover:text-white"
              >
                Explore Listings
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-white/90">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-fuchsia-300" />
              Admin-Verified Sellers
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-fuchsia-300" />
              Protected Checkout
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-fuchsia-300" />
              AI Shopping Assistant
            </span>
          </div>
        </motion.div>

        {/* Glass highlights card over the banner image */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
          className="lg:col-span-5"
        >
          <div className="relative rounded-3xl border border-white/25 bg-white/10 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/20 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-fuchsia-200">
                  <Tag className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">Marketplace Highlights</p>
                  <p className="text-xs text-white/70">Moderated &amp; verified daily</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-400/20 px-2.5 py-1 text-xs font-semibold text-fuchsia-200">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-fuchsia-300" />
                Live
              </span>
            </div>

            <div className="space-y-3">
              {highlights.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-black/25 p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-white/70">{item.text}</p>
                  </div>
                  <item.icon className="h-5 w-5 shrink-0 text-fuchsia-300" />
                </div>
              ))}

              <div className="grid grid-cols-3 gap-2.5 pt-1 text-center">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-white/15 bg-white/10 p-3"
                  >
                    <p className="text-base font-bold text-white">{stat.value}</p>
                    <p className="text-[11px] text-white/70">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
