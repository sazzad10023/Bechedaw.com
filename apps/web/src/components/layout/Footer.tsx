"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Facebook, Instagram, Linkedin, Mail, MapPin, Phone, Send, ShoppingBag, Youtube } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { Input } from "@/components/ui/input";

/** Official X (formerly Twitter) logo — lucide's Twitter bird is deprecated. */
function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Browse Listings", href: "/listings" },
  { label: "Categories", href: "/categories" },
  { label: "Become a Seller", href: "/become-seller" },
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
];

const COMPANY_LINKS = [
  { label: "About Us", href: "/about" },
  { label: "Contact Us", href: "/contact" },
  { label: "Terms & Conditions", href: "/terms" },
];

const SOCIALS = [
  { label: "Bechedaw on Facebook", href: "https://facebook.com", Icon: Facebook },
  { label: "Bechedaw on X", href: "https://x.com", Icon: XLogo },
  { label: "Bechedaw on Instagram", href: "https://instagram.com", Icon: Instagram },
  { label: "Bechedaw on LinkedIn", href: "https://linkedin.com", Icon: Linkedin },
  { label: "Bechedaw on YouTube", href: "https://youtube.com", Icon: Youtube },
];

export function Footer() {
  const [email, setEmail] = useState("");
  const { data: session } = useSession();
  const quickLinks = session?.user
    ? QUICK_LINKS.filter((l) => l.label !== "Login" && l.label !== "Register")
    : QUICK_LINKS;

  const handleNewsletter = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    toast.success("You're on the list! Fresh deals will land in your inbox.");
    setEmail("");
  };

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-12 lg:px-8">
        {/* Brand */}
        <div className="lg:col-span-4">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-foreground">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-800 to-blue-800 text-white shadow-sm">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <span>
              Bechedaw<span className="text-primary">.com</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Bangladesh&apos;s trusted community marketplace for pre-owned goods — verified sellers,
            admin-moderated listings, secure payments, and an AI assistant that helps you find
            great second-hand deals faster.
          </p>
          <div className="mt-5 flex items-center gap-2">
            {SOCIALS.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:bg-accent hover:text-primary"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        {/* Quick links */}
        <nav aria-label="Quick links" className="lg:col-span-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Quick Links</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {quickLinks.map((link) => (
              <li key={link.href + link.label}>
                <Link href={link.href} className="text-muted-foreground transition-colors hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Company */}
        <nav aria-label="Company" className="lg:col-span-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Company</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {COMPANY_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-muted-foreground transition-colors hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Contact + newsletter */}
        <div className="lg:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Get in Touch</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>House 12, Road 5, Dhanmondi, Dhaka 1205, Bangladesh</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 shrink-0 text-primary" />
              <a href="tel:+8801700000000" className="transition-colors hover:text-primary">
                +880 1700-000000
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-primary" />
              <a href="mailto:support@bechedaw.com" className="transition-colors hover:text-primary">
                support@bechedaw.com
              </a>
            </li>
          </ul>

          <p className="mt-6 text-sm font-medium text-foreground">Deal alerts, weekly</p>
          <p className="mt-1 text-xs text-muted-foreground">
            New verified listings and price drops — no spam, unsubscribe anytime.
          </p>
          <form onSubmit={handleNewsletter} className="mt-3 flex gap-2">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              aria-label="Email address for newsletter"
              className="bg-background"
            />
            <Button type="submit" className="shrink-0 gap-1.5">
              <Send className="h-4 w-4" />
              Subscribe
            </Button>
          </form>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p>© {new Date().getFullYear()} Bechedaw.com. All rights reserved.</p>
          <p>
            Buy smart, sell with trust.{" "}
            <Link href="/terms" className="font-medium text-primary hover:underline">
              Terms
            </Link>{" "}
            ·{" "}
            <Link href="/contact" className="font-medium text-primary hover:underline">
              Support
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
