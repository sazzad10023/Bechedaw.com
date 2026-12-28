"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Loader2,
  Lock,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getOrdersHref } from "@/constants/navigation";
import { ApiError, apiRequest } from "@/lib/api-client";
import { authClient, useSession } from "@/lib/auth-client";
import { conditionLabel, formatPrice, getCategoryName, getSeller, getSellerName } from "@/lib/marketplace";
import { cn } from "@/lib/utils";
import type { Listing, Order, UserRole } from "@/types";

interface ShippingForm {
  name: string;
  phone: string;
  address: string;
  city: string;
}

const INITIAL_FORM: ShippingForm = { name: "", phone: "", address: "", city: "" };

function validate(form: ShippingForm): Partial<Record<keyof ShippingForm, string>> {
  const errors: Partial<Record<keyof ShippingForm, string>> = {};
  if (form.name.trim().length < 2) errors.name = "Please enter the recipient's full name.";
  if (!/^\+?[\d\s-]{7,15}$/.test(form.phone.trim()))
    errors.phone = "Please enter a valid phone number (e.g. 01XXXXXXXXX).";
  if (form.address.trim().length < 8)
    errors.address = "Please enter your full address (house, road, area).";
  if (form.city.trim().length < 2) errors.city = "Please enter your city / district.";
  return errors;
}

const isPaymentNotConfigured = (error: unknown): boolean =>
  (error instanceof ApiError && error.status === 503) ||
  (error instanceof Error && /stripe|not configured|payment.*unavailable/i.test(error.message));

export default function CheckoutPage() {
  const params = useParams<{ listingId: string }>();
  const listingId = params.listingId;
  const router = useRouter();
  const { data: session, isPending: sessionPending } = useSession();
  const [sessionVerified, setSessionVerified] = useState(false);
  const sessionVerifyStarted = useRef(false);

  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<ShippingForm>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof ShippingForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [paymentUnavailableOrderId, setPaymentUnavailableOrderId] = useState<string | null>(null);

  const role = ((session?.user as { role?: UserRole } | undefined)?.role ?? "user") as UserRole;
  const ordersHref = getOrdersHref(role);

  /* Auth guard: bounce to login with a callback back to this checkout. */
  useEffect(() => {
    if (sessionPending || session?.user || sessionVerified) return;
    if (sessionVerifyStarted.current) return;
    sessionVerifyStarted.current = true;

    // The useSession store can hold a stale null right after login even
    // though the cookie is valid. Ask the server directly and only
    // bounce to /login if it also says there is no session.
    authClient
      .getSession()
      .then(({ data }) => {
        if (data?.session) {
          setSessionVerified(true);
        } else {
          toast.info("Please log in to complete your purchase.");
          router.replace(`/login?callbackUrl=${encodeURIComponent(`/checkout/${listingId}`)}`);
        }
      })
      .catch(() => {
        toast.info("Please log in to complete your purchase.");
        router.replace(`/login?callbackUrl=${encodeURIComponent(`/checkout/${listingId}`)}`);
      });
  }, [sessionPending, session, sessionVerified, listingId, router]);

  /* Prefill the recipient name from the signed-in user. */
  useEffect(() => {
    if (session?.user?.name) {
      setForm((prev) => (prev.name ? prev : { ...prev, name: session.user.name }));
    }
  }, [session]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apiRequest<Listing>(`/api/listings/${listingId}`)
      .then((res) => {
        if (!active) return;
        if (!res.data) setError("This listing could not be found. It may have been sold or removed.");
        else setListing(res.data);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load this listing.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [listingId, reloadKey]);

  const update = (field: keyof ShippingForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listing || submitting) return;
    const validation = validate(form);
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      toast.error("Please complete your shipping details.");
      return;
    }

    setSubmitting(true);
    setPaymentUnavailableOrderId(null);
    const shippingAddress = `${form.name.trim()}, ${form.phone.trim()}, ${form.address.trim()}, ${form.city.trim()}`;
    let orderId: string | null = null;
    try {
      const orderRes = await apiRequest<Order>("/api/orders", {
        method: "POST",
        body: JSON.stringify({ listingId: listing._id, shippingAddress }),
      });
      orderId = orderRes.data?._id ?? null;
      if (!orderId) throw new Error("Order could not be created. Please try again.");

      const checkoutRes = await apiRequest<{ url?: string }>("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ orderId }),
      });
      const url = checkoutRes.data?.url;
      if (!url) throw new Error("Payment session could not be started. Please try again.");

      toast.success("Order created — redirecting to secure payment…");
      window.location.href = url;
    } catch (err: unknown) {
      if (isPaymentNotConfigured(err)) {
        setPaymentUnavailableOrderId(orderId ?? "");
        toast.error(
          "Online payment is not configured yet. Your order has been saved — you can review it under My Orders."
        );
      } else {
        toast.error(err instanceof Error ? err.message : "Checkout failed. Please try again.");
      }
      setSubmitting(false);
    }
  };

  if (sessionPending || (!session?.user && !error)) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-9 w-48" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="h-9 w-48" />
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="h-7 w-7" />
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Checkout unavailable</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{error}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => setReloadKey((k) => k + 1)} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
          <Link href="/listings">
            <Button variant="outline">Browse listings</Button>
          </Link>
        </div>
      </main>
    );
  }

  const isSold = listing.status === "sold";
  const fieldError = (field: keyof ShippingForm) =>
    errors[field] ? (
      <p role="alert" className="mt-1.5 text-xs text-destructive">
        {errors[field]}
      </p>
    ) : null;
  const inputClass = (field: keyof ShippingForm) =>
    cn("h-10 bg-background", errors[field] && "border-destructive focus-visible:ring-destructive/40");

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href={`/listings/${listing._id}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to listing
      </Link>
      <h1 className="text-3xl font-bold tracking-tight text-foreground">Checkout</h1>
      <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
        Confirm your shipping details, then pay securely with Stripe.
      </p>

      {paymentUnavailableOrderId !== null && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>
              <strong>Online payment isn&apos;t configured yet</strong> (Stripe keys are missing on
              the server), so we couldn&apos;t start the payment session.
              {paymentUnavailableOrderId
                ? " Your order has been saved as unpaid — you can review it under My Orders and complete payment once it's enabled."
                : " Please try again later or contact support."}
            </span>
          </p>
          <Link href={ordersHref} className="shrink-0">
            <Button variant="outline" className="bg-card">
              View My Orders
            </Button>
          </Link>
        </div>
      )}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        {/* Shipping form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-2xl border border-border bg-card p-6 shadow-xs sm:p-8"
        >
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <MapPin className="h-5 w-5 text-primary" />
            Shipping Address
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="checkout-name" className="mb-1.5 block text-sm font-medium text-foreground">
                Full Name
              </label>
              <Input
                id="checkout-name"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Recipient's name"
                autoComplete="name"
                className={inputClass("name")}
              />
              {fieldError("name")}
            </div>
            <div>
              <label htmlFor="checkout-phone" className="mb-1.5 block text-sm font-medium text-foreground">
                Phone Number
              </label>
              <Input
                id="checkout-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="01XXXXXXXXX"
                autoComplete="tel"
                className={inputClass("phone")}
              />
              {fieldError("phone")}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="checkout-address" className="mb-1.5 block text-sm font-medium text-foreground">
                Address
              </label>
              <Input
                id="checkout-address"
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                placeholder="House, road, area — e.g. House 12, Road 5, Dhanmondi"
                autoComplete="street-address"
                className={inputClass("address")}
              />
              {fieldError("address")}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="checkout-city" className="mb-1.5 block text-sm font-medium text-foreground">
                City / District
              </label>
              <Input
                id="checkout-city"
                value={form.city}
                onChange={(e) => update("city", e.target.value)}
                placeholder="e.g. Dhaka"
                autoComplete="address-level2"
                className={inputClass("city")}
              />
              {fieldError("city")}
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={submitting || isSold}
            className="mt-7 h-12 w-full gap-2 rounded-xl text-base shadow-sm"
          >
            {submitting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Creating order &amp; payment session…
              </>
            ) : isSold ? (
              "This item has been sold"
            ) : (
              <>
                <CreditCard className="h-5 w-5" />
                Pay {formatPrice(listing.price)} with Stripe
              </>
            )}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5 text-primary" />
            You&apos;ll be redirected to Stripe&apos;s secure checkout. Card details never touch
            Bechedaw servers.
          </p>
        </form>

        {/* Order summary */}
        <aside className="rounded-2xl border border-border bg-card p-6 shadow-xs lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-foreground">Order Summary</h2>
          <div className="mt-4 flex gap-3.5">
            {listing.images?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={listing.images[0]}
                alt={listing.title}
                className="h-20 w-20 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Package className="h-8 w-8" />
              </span>
            )}
            <div className="min-w-0">
              <p className="line-clamp-2 font-semibold text-foreground">{listing.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {getCategoryName(listing)} · {conditionLabel(listing.condition)}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Sold by {getSellerName(getSeller(listing))} · {listing.location}
              </p>
              {isSold && (
                <Badge variant="destructive" className="mt-1.5">
                  Sold
                </Badge>
              )}
            </div>
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Item price</dt>
              <dd className="font-medium text-foreground">{formatPrice(listing.price)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted-foreground">Delivery</dt>
              <dd className="font-medium text-foreground">Arranged with seller</dd>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3 text-base">
              <dt className="font-semibold text-foreground">Total</dt>
              <dd className="font-extrabold text-primary">{formatPrice(listing.price)}</dd>
            </div>
          </dl>

          <p className="mt-4 flex items-start gap-2 rounded-xl bg-accent/60 px-3.5 py-3 text-xs leading-relaxed text-accent-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            The final amount is verified on our server against the listing price before payment —
            you will only ever be charged the verified total.
          </p>
        </aside>
      </div>
    </main>
  );
}
