"use client";

import { motion } from "framer-motion";
import { BadgeCheck, FileCheck2, Lock, MessageSquareQuote, Sparkles } from "lucide-react";

const BENEFITS = [
  {
    title: "Verified Sellers",
    description:
      "Every seller application is reviewed and approved by an admin before they can publish listings.",
    icon: BadgeCheck,
  },
  {
    title: "Moderated Listings",
    description:
      "All product listings go through moderation to ensure clear descriptions, fair pricing, and authenticity.",
    icon: FileCheck2,
  },
  {
    title: "Secure Payments",
    description:
      "Server-verified online checkout protects buyers and sellers from risky cash or manual transfers.",
    icon: Lock,
  },
  {
    title: "Community Reviews",
    description:
      "Verified buyer ratings and feedback on delivered orders help you choose trusted sellers.",
    icon: MessageSquareQuote,
  },
  {
    title: "AI Shopping Assistant",
    description:
      "Describe what you need in natural language and let Bechedaw Assistant match real listings.",
    icon: Sparkles,
  },
];

export function WhyChooseSection() {
  return (
    <section className="border-t border-border/70 bg-muted/30 py-14 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Why Choose Bechedaw.com?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Built from the ground up to solve trust, discovery, and payment safety in second-hand
            commerce.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((benefit, index) => {
            const Icon = benefit.icon;
            return (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: index * 0.06 }}
                className="flex h-full flex-col rounded-xl border border-border bg-card p-6 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
              >
                <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mb-2 text-base font-semibold text-foreground">{benefit.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {benefit.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
