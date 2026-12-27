"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Edit, Eye, PackagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface SellerListingItem {
  _id: string;
  title: string;
  price: number;
  status: string;
  views: number;
  createdAt: string;
}

function SellerListingsContent() {
  const [listings, setListings] = useState<SellerListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<SellerListingItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadListings = async () => {
    try {
      const res = await apiRequest<SellerListingItem[]>("/api/listings/my/listings");
      setListings(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load listings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadListings();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/listings/${deleteTarget._id}`, { method: "DELETE" });
      toast.success("Listing removed successfully");
      setDeleteTarget(null);
      await loadListings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete listing");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell
      role="seller"
      title="My Listings"
      subtitle="Manage your published, pending, and sold listings."
    >
      <div className="mb-5 flex justify-end">
        <Link href="/dashboard/seller/listings/create">
          <Button className="gap-2">
            <PackagePlus className="h-4 w-4" />
            Create Listing
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <h2 className="text-lg font-semibold text-foreground">No listings created yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your first pre-owned product listing for admin approval.
          </p>
          <Link href="/dashboard/seller/listings/create" className="mt-4 inline-block">
            <Button>Create Listing</Button>
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Views</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {listings.map((item) => (
                <tr key={item._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">{item.title}</td>
                  <td className="px-4 py-3 font-semibold">{formatCurrency(item.price)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        item.status === "approved" || item.status === "active"
                          ? "default"
                          : "secondary"
                      }
                      className="capitalize"
                    >
                      {item.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {item.views}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link href={`/dashboard/seller/listings/${item._id}/edit`}>
                        <Button size="sm" variant="outline" className="gap-1">
                          <Edit className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                      </Link>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDeleteTarget(item)}
                        className="gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Listing"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? Historical order records will remain unaffected.`}
        confirmLabel="Delete Listing"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}

export default function SellerListingsPage() {
  return (
    <AuthGuard allowedRoles={["seller"]} requireApprovedSeller>
      <SellerListingsContent />
    </AuthGuard>
  );
}
