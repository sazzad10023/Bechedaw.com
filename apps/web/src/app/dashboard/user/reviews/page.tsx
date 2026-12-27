"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface ReviewItem {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  listingId?: { title?: string } | null;
  sellerId?: { name?: string; businessName?: string } | null;
}

function MyReviewsContent() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiRequest<ReviewItem[]>("/api/reviews/my-reviews");
        setReviews(res.data ?? []);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load reviews");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <DashboardShell
      role="user"
      title="My Reviews"
      subtitle="Reviews you have submitted for delivered orders."
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <Star className="mx-auto mb-3 h-8 w-8 text-primary" />
          <h2 className="text-base font-semibold text-foreground">No reviews yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            You can leave a review from My Orders once an order is marked delivered.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review._id} className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">
                  {review.listingId?.title ?? "Purchased Item"}
                </h3>
                <span className="flex items-center gap-1 text-sm font-semibold text-amber-600">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {review.rating}/5
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{review.comment}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                Seller: {review.sellerId?.businessName || review.sellerId?.name || "Seller"} •{" "}
                {new Date(review.createdAt).toLocaleDateString()}
              </p>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

export default function UserReviewsPage() {
  return (
    <AuthGuard allowedRoles={["user"]}>
      <MyReviewsContent />
    </AuthGuard>
  );
}
