"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, FileText, Loader2, Store, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface SellerApplicationRecord {
  _id: string;
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt?: string;
}

function BecomeSellerContent() {
  const router = useRouter();
  const [application, setApplication] = useState<SellerApplicationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [businessName, setBusinessName] = useState("");
  const [businessDescription, setBusinessDescription] = useState("");
  const [nidOrDocument, setNidOrDocument] = useState("");

  useEffect(() => {
    let active = true;
    const loadApplication = async () => {
      try {
        const res = await apiRequest<SellerApplicationRecord | null>("/api/seller-applications/me");
        if (!active) return;
        setApplication(res.data ?? null);
        if (res.data?.status === "approved") {
          router.replace("/dashboard/seller");
        }
      } catch {
        // Ignore if none found
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadApplication();
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!businessName.trim() || !businessDescription.trim() || !nidOrDocument.trim()) {
      toast.error("All fields are required.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<SellerApplicationRecord>("/api/seller-applications", {
        method: "POST",
        body: JSON.stringify({
          businessName: businessName.trim(),
          businessDescription: businessDescription.trim(),
          nidOrDocument: nidOrDocument.trim(),
        }),
      });
      setApplication(res.data ?? null);
      toast.success("Seller application submitted for admin review!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit application");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-12">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
            <Store className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Become a Seller</h1>
            <p className="text-sm text-muted-foreground">
              Submit your business details and verification document for admin approval.
            </p>
          </div>
        </div>

        {application && application.status === "pending" && (
          <div className="rounded-xl border border-border bg-accent/40 p-5">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Clock className="h-5 w-5 text-primary" />
              Application Pending Review
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Business: <strong className="text-foreground">{application.businessName}</strong>. An
              admin will review your verification document shortly.
            </p>
          </div>
        )}

        {application && application.status === "approved" && (
          <div className="rounded-xl border border-primary/30 bg-accent/40 p-5">
            <div className="flex items-center gap-2 font-semibold text-primary">
              <CheckCircle2 className="h-5 w-5" />
              Application Approved
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Redirecting you to the Seller Dashboard...
            </p>
          </div>
        )}

        {application && application.status === "rejected" && (
          <div className="mb-6 rounded-xl border border-destructive/30 bg-destructive/10 p-5">
            <div className="flex items-center gap-2 font-semibold text-destructive">
              <XCircle className="h-5 w-5" />
              Previous Application Rejected
            </div>
            {application.rejectionReason && (
              <p className="mt-1.5 text-sm text-destructive">{application.rejectionReason}</p>
            )}
            <p className="mt-1.5 text-xs text-muted-foreground">
              You can submit a new application below with updated details.
            </p>
          </div>
        )}

        {(!application || application.status === "rejected") && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="businessName"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Business / Shop Name
              </label>
              <Input
                id="businessName"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Dhaka Pre-Owned Tech"
              />
            </div>

            <div>
              <label
                htmlFor="businessDescription"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Business Description
              </label>
              <textarea
                id="businessDescription"
                required
                rows={4}
                value={businessDescription}
                onChange={(e) => setBusinessDescription(e.target.value)}
                placeholder="Describe what you plan to sell and your product quality standards..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="nidOrDocument"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-foreground"
              >
                <FileText className="h-4 w-4 text-primary" />
                NID / Verification Document URL
              </label>
              <Input
                id="nidOrDocument"
                required
                value={nidOrDocument}
                onChange={(e) => setNidOrDocument(e.target.value)}
                placeholder="https://example.com/nid-document.pdf"
              />
            </div>

            <Button type="submit" disabled={submitting} className="h-10 w-full gap-2">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Seller Application"
              )}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function BecomeSellerPage() {
  return (
    <AuthGuard allowedRoles={["user", "seller"]}>
      <BecomeSellerContent />
    </AuthGuard>
  );
}
