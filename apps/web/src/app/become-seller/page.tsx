import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  Camera,
  ClipboardCheck,
  PackagePlus,
  ShieldCheck,
  Star,
  Store,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Become a Seller — Bechedaw.com",
  description:
    "Open your verified seller storefront on Bechedaw.com: admin approval, moderated listings, secure Stripe payments and buyer reviews.",
};

const STEPS = [
  {
    icon: UserPlus,
    title: "Create a seller account",
    text: "Register and choose “Sell”. Tell us who you are and where you're based — it takes two minutes.",
  },
  {
    icon: ClipboardCheck,
    title: "Get admin approval",
    text: "Our team reviews every seller application. Once approved, you receive the verified-seller badge buyers look for.",
  },
  {
    icon: PackagePlus,
    title: "List your pre-owned goods",
    text: "Add photos, an honest condition grade and your price. Listings pass a quick moderation check, then go live.",
  },
  {
    icon: Banknote,
    title: "Sell & get paid securely",
    text: "Buyers pay through Stripe checkout — no cash-on-delivery chasing. Track sales and earnings from your seller dashboard.",
  },
];

const BENEFITS = [
  {
    icon: BadgeCheck,
    title: "Verified badge",
    text: "Admin approval sets you apart from anonymous social-media sellers and builds instant buyer trust.",
  },
  {
    icon: ShieldCheck,
    title: "Protected payments",
    text: "Payments are collected and verified through Stripe before orders are confirmed.",
  },
  {
    icon: Star,
    title: "Reviews that compound",
    text: "Every delivered order can earn a buyer review, growing your rating and your future sales.",
  },
  {
    icon: TrendingUp,
    title: "AI-powered discovery",
    text: "Our assistant recommends your listings to buyers searching in plain language, around the clock.",
  },
  {
    icon: Camera,
    title: "Simple listing tools",
    text: "A focused dashboard for creating, editing and tracking listings, orders and sales.",
  },
  {
    icon: Store,
    title: "No shop rent",
    text: "Your storefront is your seller profile — reach buyers across Bangladesh without overhead.",
  },
];

const FAQS = [
  {
    q: "Who can sell on Bechedaw.com?",
    a: "Anyone in Bangladesh with pre-owned goods to sell. Seller accounts are reviewed and approved by an admin before listings can be published, which keeps the marketplace trustworthy for everyone.",
  },
  {
    q: "What can I sell?",
    a: "Quality pre-owned items: electronics, furniture, vehicles, books, fashion, home appliances and more. Illegal, counterfeit or hazardous items are prohibited and will be removed.",
  },
  {
    q: "How do payments work?",
    a: "Buyers check out securely via Stripe. The amount is verified on our server against your listing price, and you can follow payment and order status from your seller dashboard.",
  },
  {
    q: "I already have a buyer account. Can I start selling?",
    a: "Yes — sign in and apply from your dashboard's “Become a Seller” page. Once an admin approves your application, your account gains full seller access.",
  },
];

export default function BecomeSellerPage() {
  return (
    <main>
      {/* Hero */}
      <section className="border-b border-border/70 bg-gradient-to-b from-accent/40 via-background to-background">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <Badge variant="accent" className="mb-4 gap-1.5 px-3 py-1 text-xs">
            <Store className="h-3.5 w-3.5" />
            Sell on Bechedaw.com
          </Badge>
          <h1 className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Turn your unused goods into <span className="text-primary">trusted sales</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Join verified community sellers reaching buyers across Bangladesh — with moderated
            listings, secure Stripe payments, and an AI assistant that brings shoppers to your
            products.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <Link href="/register?role=seller">
              <Button size="lg" className="gap-2 rounded-xl shadow-sm">
                Register as a Seller
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/dashboard/user/become-seller">
              <Button size="lg" variant="outline" className="rounded-xl bg-card">
                Already registered? Apply here
              </Button>
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Seller accounts are reviewed by an admin before activation.
          </p>
        </div>
      </section>

      {/* Steps */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          How selling works
        </h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="relative rounded-2xl border border-border bg-card p-6 shadow-xs"
            >
              <span className="absolute right-5 top-4 text-4xl font-extrabold text-accent">
                {index + 1}
              </span>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                <step.icon className="h-5.5 w-5.5" />
              </span>
              <h3 className="mt-4 font-semibold text-foreground">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Benefits */}
      <section className="border-y border-border/70 bg-muted/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Why sellers choose Bechedaw
          </h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map((benefit) => (
              <article
                key={benefit.title}
                className="rounded-2xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                  <benefit.icon className="h-5.5 w-5.5" />
                </span>
                <h3 className="mt-4 font-semibold text-foreground">{benefit.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{benefit.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Seller FAQs
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((faq) => (
            <details
              key={faq.q}
              className="group rounded-2xl border border-border bg-card px-6 py-4 shadow-xs open:border-primary/40"
            >
              <summary className="cursor-pointer list-none font-semibold text-foreground marker:hidden [&::-webkit-details-marker]:hidden">
                {faq.q}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-12 rounded-3xl bg-gradient-to-br from-violet-700 to-violet-600 px-6 py-10 text-center text-white shadow-md sm:px-10">
          <h2 className="text-2xl font-bold tracking-tight">Ready to start selling?</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-white/85 sm:text-base">
            Create your seller account today and list your first item as soon as an admin approves
            you.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/register?role=seller">
              <Button size="lg" variant="secondary" className="gap-2 rounded-xl">
                Register as a Seller
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/login?callbackUrl=%2Fdashboard%2Fuser%2Fbecome-seller">
              <Button
                size="lg"
                variant="outline"
                className="rounded-xl border-white/50 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                Sign in &amp; apply
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
