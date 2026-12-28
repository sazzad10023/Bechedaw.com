import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About Us — Bechedaw.com",
  description:
    "Bechedaw.com is Bangladesh's trusted community marketplace for pre-owned goods, with verified sellers, moderated listings and secure payments.",
};

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Trust first",
    text: "Every seller is reviewed and approved by an admin before they can list, and every listing is moderated before it goes live.",
  },
  {
    icon: CreditCard,
    title: "Secure payments",
    text: "Checkout runs through Stripe and payments are verified server-side, so buyers never send money into the void of a chat thread.",
  },
  {
    icon: Sparkles,
    title: "AI-assisted discovery",
    text: "Our shopping assistant understands plain language — “used iPhone under 30,000 BDT in Dhaka” — and surfaces matching verified deals.",
  },
  {
    icon: Leaf,
    title: "A second life for goods",
    text: "Every pre-owned purchase keeps a good product in use and out of landfill, and saves the buyer money at the same time.",
  },
];

const STATS = [
  { value: "100%", label: "Listings moderated" },
  { value: "3", label: "Roles with strict access control" },
  { value: "64", label: "Districts we aim to serve" },
  { value: "24/7", label: "AI assistant availability" },
];

export default function AboutPage() {
  return (
    <main>
      {/* Hero */}
      <section className="border-b border-border/70 bg-gradient-to-b from-accent/40 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <Badge variant="accent" className="mb-4 gap-1.5 px-3 py-1 text-xs">
            <Users className="h-3.5 w-3.5" />
            Our Story
          </Badge>
          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            A community marketplace built on <span className="text-primary">real trust</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Buying and selling pre-owned goods in Bangladesh too often happens in chaotic
            social-media groups — no verification, no moderation, no payment protection.
            Bechedaw.com replaces that chaos with verified sellers, admin-approved listings,
            secure online payments, and reviews from real buyers.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <Link href="/listings">
              <Button size="lg" className="gap-2 rounded-xl shadow-sm">
                Explore Listings
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/become-seller">
              <Button size="lg" variant="outline" className="rounded-xl bg-card">
                Become a Seller
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-border bg-card p-6 text-center shadow-xs"
            >
              <dt className="order-2 mt-1 block text-sm text-muted-foreground">{stat.label}</dt>
              <dd className="text-3xl font-extrabold text-primary">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Mission */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Why we built Bechedaw
          </h2>
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            <p>
              Students selling textbooks, families upgrading furniture, freelancers passing on a
              laptop — the second-hand economy already exists. What was missing is a place where
              both sides can feel safe: sellers who are who they claim to be, listings that an
              admin has actually looked at, and payments that are verified before an order is
              confirmed.
            </p>
            <p>
              That is the marketplace we are building, one verified seller and one honest listing
              at a time. Buyers get fair prices on quality pre-owned goods; sellers get a trusted
              storefront without renting a shop.
            </p>
          </div>
          <ul className="mt-6 space-y-2.5 text-sm text-foreground">
            {[
              "Admin-verified sellers and moderated listings",
              "Stripe-powered checkout with server-side verification",
              "Buyer reviews that keep quality high",
              "AI assistant for natural-language product search",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <BadgeCheck className="mt-0.5 h-4.5 w-4.5 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-3xl border border-border bg-gradient-to-br from-violet-700 to-violet-600 p-8 text-white shadow-md sm:p-10">
          <HeartHandshake className="h-10 w-10" />
          <blockquote className="mt-5 text-xl font-semibold leading-relaxed sm:text-2xl">
            “Bechedaw” means <em>sell it</em> — because the things sitting unused in your home are
            exactly what someone in your community is looking for.
          </blockquote>
          <p className="mt-4 text-sm text-white/85">
            Our promise: if it is listed here, a verified seller stands behind it and our team has
            reviewed it.
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          What we stand for
        </h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value) => (
            <article
              key={value.title}
              className="rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                <value.icon className="h-5.5 w-5.5" />
              </span>
              <h3 className="mt-4 font-semibold text-foreground">{value.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{value.text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
