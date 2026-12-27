"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface ListingDetailResponse {
  listing: {
    _id: string;
    title: string;
    description: string;
    price: number;
    categoryId: string;
    condition: "new" | "like-new" | "used" | "refurbished";
    location: string;
    images: string[];
  };
  hasConfirmedOrders: boolean;
}

function EditListingContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasConfirmedOrders, setHasConfirmedOrders] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [condition, setCondition] = useState<"new" | "like-new" | "used" | "refurbished">("used");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [imagesText, setImagesText] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiRequest<ListingDetailResponse>(
          `/api/listings/my/listings/${params.id}`
        );
        if (res.data) {
          const l = res.data.listing;
          setTitle(l.title);
          setDescription(l.description);
          setCondition(l.condition);
          setPrice(String(l.price));
          setLocation(l.location);
          setImagesText(l.images.join(", "));
          setHasConfirmedOrders(res.data.hasConfirmedOrders);
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load listing");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [params.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const images = imagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await apiRequest(`/api/listings/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          condition,
          price: Number(price),
          location: location.trim(),
          images,
        }),
      });
      toast.success("Listing updated successfully!");
      router.push("/dashboard/seller/listings");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update listing");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      role="seller"
      title="Edit Listing"
      subtitle="Update listing details and product images."
    >
      {loading ? (
        <div className="space-y-4"><Skeleton className="h-8 w-56" /><Skeleton className="h-40 w-full" /></div>
      ) : (
        <div className="max-w-2xl space-y-4">
          {hasConfirmedOrders && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                This listing has existing confirmed orders and cannot be modified so buyer purchase
                records remain accurate.
              </p>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-xs"
          >
            <div>
              <label className="mb-1.5 block text-sm font-medium">Title</label>
              <Input
                required
                disabled={hasConfirmedOrders}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">Description</label>
              <textarea
                required
                disabled={hasConfirmedOrders}
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-50"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Condition</label>
                <select
                  disabled={hasConfirmedOrders}
                  value={condition}
                  onChange={(e) =>
                    setCondition(e.target.value as "new" | "like-new" | "used" | "refurbished")
                  }
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-50"
                >
                  <option value="new">New</option>
                  <option value="like-new">Like New</option>
                  <option value="used">Used</option>
                  <option value="refurbished">Refurbished</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Price (BDT)</label>
                <Input
                  type="number"
                  min={1}
                  required
                  disabled={hasConfirmedOrders}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Location</label>
                <Input
                  required
                  disabled={hasConfirmedOrders}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Images (comma-separated URLs)
              </label>
              <Input
                required
                disabled={hasConfirmedOrders}
                value={imagesText}
                onChange={(e) => setImagesText(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={saving || hasConfirmedOrders} className="gap-2">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}

export default function EditListingPage() {
  return (
    <AuthGuard allowedRoles={["seller"]} requireApprovedSeller>
      <EditListingContent />
    </AuthGuard>
  );
}
