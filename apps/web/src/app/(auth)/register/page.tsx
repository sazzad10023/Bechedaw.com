"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ShoppingBag, Store, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const validatePassword = (password: string): string | null => {
  if (password.length < 6) {
    return "Password must be at least 6 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  return null;
};

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Accept both ?role=seller (home/become-seller CTAs) and ?role=sell.
  const roleParam = searchParams.get("role");
  const initialRole = roleParam === "seller" || roleParam === "sell" ? "seller" : "user";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [role, setRole] = useState<"user" | "seller">(initialRole);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!name.trim() || !email.trim() || !password || !profileImage.trim()) {
      setErrorMessage("Please fill in all required fields including your profile image URL.");
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
        image: profileImage.trim(),
        // Custom fields configured in BetterAuth additionalFields
        role,
        profileImage: profileImage.trim(),
      } as Parameters<typeof signUp.email>[0]);

      if (result.error) {
        const message = result.error.message || "Registration failed.";
        setErrorMessage(message);
        toast.error(message);
        return;
      }

      if (role === "seller") {
        toast.success("Seller account created! An admin will review and approve your account.");
        router.push("/dashboard/seller");
      } else {
        toast.success("Account created successfully! Welcome to Bechedaw.com.");
        router.push("/dashboard/user");
      }
      router.refresh();
    } catch {
      setErrorMessage("Unable to create account right now. Please try again.");
      toast.error("Registration failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-md sm:p-8">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
            <UserPlus className="h-5 w-5" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Create Your Account
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Join Bechedaw.com to buy or sell verified pre-owned products.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role Selection */}
          <div>
            <span className="mb-2 block text-sm font-medium text-foreground">I want to</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("user")}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors",
                  role === "user"
                    ? "border-primary bg-accent/60 text-foreground"
                    : "border-border hover:bg-muted/50"
                )}
              >
                <ShoppingBag className="mb-1.5 h-5 w-5 text-primary" />
                <span className="text-sm font-semibold">Buy</span>
                <span className="text-xs text-muted-foreground">Active immediately</span>
              </button>

              <button
                type="button"
                onClick={() => setRole("seller")}
                className={cn(
                  "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors",
                  role === "seller"
                    ? "border-primary bg-accent/60 text-foreground"
                    : "border-border hover:bg-muted/50"
                )}
              >
                <Store className="mb-1.5 h-5 w-5 text-primary" />
                <span className="text-sm font-semibold">Sell</span>
                <span className="text-xs text-muted-foreground">Requires admin approval</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium text-foreground">
              Full Name
            </label>
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ayesha Rahman"
            />
          </div>

          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
              Email Address
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="profileImage"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Profile Image URL
            </label>
            <Input
              id="profileImage"
              type="url"
              required
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-foreground">
              Password
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 chars, 1 uppercase & 1 lowercase"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Minimum 6 characters, including at least one uppercase and one lowercase letter.
            </p>
          </div>

          <Button type="submit" disabled={isSubmitting} className="h-10 w-full gap-2">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create Account"
            )}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-[calc(100vh-4rem)]" />}>
      <RegisterFormContent />
    </Suspense>
  );
}
