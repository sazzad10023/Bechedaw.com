"use client";

import { motion } from "framer-motion";
import { CheckCircle, CreditCard, Search, UserPlus } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "Create Your Account",
    description: "Register in seconds as a Buyer or apply as a verified Seller.",
    icon: UserPlus,
  },
  {
    step: "02",
    title: "List or Browse Products",
    description: "Sellers publish moderated listings while buyers search by category, price, and location.",
    icon: Search,
  },
  {
    step: "03",
    title: "Complete a Secure Transaction",
    description: "Checkout safely through our verified online payment gateway.",
    icon: CreditCard,
  },
  {
    step: "04",
    title: "Receive & Leave a Review",
    description: "Confirm delivery of your item and rate the seller to strengthen community trust.",
    icon: CheckCircle,
  },
];

export function HowItWorksSection() {
  return (
    <section className="border-y border-border/70 bg-muted/40 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            How Bechedaw.com Works
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            A simple, transparent four-step process built for safe community trading.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((item, index) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.08 }}
                className="flex h-full flex-col rounded-xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-bold tracking-wider text-muted-foreground">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mb-2 text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
