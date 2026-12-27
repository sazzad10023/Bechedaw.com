"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Armchair, BookOpen, Car, Laptop, Shirt, WashingMachine } from "lucide-react";

const POPULAR_CATEGORIES = [
  {
    name: "Electronics",
    slug: "Electronics",
    subtitle: "Phones, laptops & gadgets",
    icon: Laptop,
  },
  {
    name: "Furniture",
    slug: "Furniture",
    subtitle: "Sofas, desks & decor",
    icon: Armchair,
  },
  {
    name: "Vehicles",
    slug: "Vehicles",
    subtitle: "Cars, bikes & accessories",
    icon: Car,
  },
  {
    name: "Books",
    slug: "Books",
    subtitle: "Textbooks, novels & guides",
    icon: BookOpen,
  },
  {
    name: "Fashion",
    slug: "Fashion",
    subtitle: "Clothing, shoes & watches",
    icon: Shirt,
  },
  {
    name: "Home Appliances",
    slug: "Home Appliances",
    subtitle: "Kitchen & daily essentials",
    icon: WashingMachine,
  },
];

export function PopularCategoriesSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 text-center sm:text-left">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Popular Categories
        </h2>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
          Browse pre-owned products organized by category.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
        {POPULAR_CATEGORIES.map((category, index) => {
          const Icon = category.icon;
          return (
            <motion.div
              key={category.name}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
            >
              <Link
                href={`/listings?category=${encodeURIComponent(category.slug)}`}
                className="group flex h-full flex-col items-center rounded-xl border border-border bg-card p-5 text-center shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:bg-accent/40 hover:shadow-md"
              >
                <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="text-sm font-semibold text-foreground">{category.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">{category.subtitle}</p>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
