"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api-client";

interface CategoryOption {
  _id: string;
  name: string;
}

function CreateListingContent() {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [condition, setCondition] = useState<"new" | "like-new" | "used" | "refurbished">("used");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [imagesText, setImagesText] = useState("");

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await apiRequest<CategoryOption[]>("/api/categories");
        const list = res.data ?? [];
        setCategories(list);
        if (list[0]?._id) {
          setCategoryId(list[0]._id);
        }
      } catch {
        // Leave empty if none exist yet
      } finally {
        setCategoriesLoading(false);
      }
    };
    void loadCategories();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const images = imagesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (images.length === 0) {
      toast.error("Please provide at least one valid image URL.");
      return;
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      toast.error("Please enter a valid positive price.");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/api/listings", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          categoryId,
          condition,
          price: numericPrice,
          location: location.trim(),
          images,
        }),
      });
      toast.success("Listing created and submitted for admin approval!");
      router.push("/dashboard/seller/listings");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create listing");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      role="seller"
      title="Create Listing"
      subtitle="New listings are saved as pending until approved by an admin."
    >
      <form
        onSubmit={handleSubmit}
        className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-6 shadow-xs"
      >
        <div>
          <label className="mb-1.5 block text-sm font-medium">Title</label>
          <Input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. iPhone 13 128GB Midnight"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">Description</label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe condition, included accessories, battery health, etc."
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Category</label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {categories.length === 0 ? (
                <option value="">{categoriesLoading ? "Loading categories…" : "No active categories"}</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Condition</label>
            <select
              value={condition}
              onChange={(e) =>
                setCondition(e.target.value as "new" | "like-new" | "used" | "refurbished")
              }
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="new">New</option>
              <option value="like-new">Like New</option>
              <option value="used">Used</option>
              <option value="refurbished">Refurbished</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Price (BDT)</label>
            <Input
              type="number"
              min={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="25000"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Location</label>
            <Input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Dhanmondi, Dhaka"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Images (comma-separated URLs)
          </label>
          <Input
            required
            value={imagesText}
            onChange={(e) => setImagesText(e.target.value)}
            placeholder="https://example.com/photo1.jpg, https://example.com/photo2.jpg"
          />
        </div>

        <Button type="submit" disabled={submitting || categoriesLoading || categories.length === 0} className="gap-2">
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Submit Listing
        </Button>
      </form>
    </DashboardShell>
  );
}

export default function CreateListingPage() {
  return (
    <AuthGuard allowedRoles={["seller"]} requireApprovedSeller>
      <CreateListingContent />
    </AuthGuard>
  );
}
