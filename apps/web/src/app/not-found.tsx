import Link from "next/link";
import { ArrowLeft, Home, PackageSearch, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-accent text-primary">
        <PackageSearch className="h-10 w-10" />
        <span className="absolute -right-2 -top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground shadow-sm">
          404
        </span>
      </span>
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        This page was already <span className="text-primary">sold</span>… or never existed
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        The page you&apos;re looking for couldn&apos;t be found. It may have been moved, removed,
        or the link has a typo. Plenty of verified deals are still waiting for you.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/listings">
          <Button size="lg" className="gap-2 rounded-xl shadow-sm">
            <ShoppingBag className="h-5 w-5" />
            Browse Listings
          </Button>
        </Link>
        <Link href="/">
          <Button size="lg" variant="outline" className="gap-2 rounded-xl bg-card">
            <Home className="h-5 w-5" />
            Go Home
          </Button>
        </Link>
      </div>
      <Link
        href="/categories"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Or shop by category
      </Link>
    </main>
  );
}
