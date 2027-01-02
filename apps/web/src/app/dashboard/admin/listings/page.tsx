"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, ShieldAlert, Trash2, Pin } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface AdminListing {
  _id: string;
  title: string;
  description: string;
  price: number;
  status: string;
  isFeatured: boolean;
  views: number;
  isDeleted: boolean;
  categoryId?: { name?: string } | null;
  sellerId?: { name?: string; email?: string; businessName?: string } | null;
  createdAt: string;
}

function ManageListingsContent() {
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState("newest");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [moderateTarget, setModerateTarget] = useState<{ id: string; title: string } | null>(null);
  const [moderateStatus, setModerateStatus] = useState<"approved" | "rejected">("approved");
  const [isFeatured, setIsFeatured] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [moderating, setModerating] = useState(false);

  const loadListings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminListing[]>(
        `/api/admin/listings?q=${encodeURIComponent(search)}&status=${encodeURIComponent(statusFilter)}&sort=${encodeURIComponent(sort)}`
      );
      setListings(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load listings");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sort]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  const handleModerate = async (id: string, status: "approved" | "rejected", featured: boolean) => {
    setModerating(true);
    try {
      await apiRequest(`/api/admin/listings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, isFeatured: featured }),
      });
      toast.success(`Listing ${status}`);
      setModerateTarget(null);
      void loadListings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update listing");
    } finally {
      setModerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await apiRequest(`/api/admin/listings/${id}`, { method: "DELETE" });
      toast.success("Listing removed");
      setDeleteTarget(null);
      void loadListings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove listing");
    } finally {
      setDeleting(false);
    }
  };

  const statusVariant = (status: string) => {
    switch (status) {
      case "approved":
      case "active":
        return "default";
      case "pending":
        return "secondary";
      case "rejected":
        return "destructive";
      case "sold":
        return "outline";
      default:
        return "secondary";
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Manage Listings"
      subtitle="View, search, filter, approve/reject, feature, and remove platform listings."
    >
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="flex w-full sm:w-auto items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search title or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="sold">Sold</option>
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="views">Most Viewed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">No listings found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No listings match your filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Seller</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Views</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {listings.map((listing) => (
                <tr key={listing._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground truncate max-w-xs">
                    {listing.title}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {listing.sellerId?.businessName || listing.sellerId?.name || "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {listing.categoryId?.name ?? "General"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    {formatCurrency(listing.price)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant(listing.status)} className="capitalize">
                      {listing.status}
                    </Badge>
                    {listing.isFeatured && (
                      <span className="ml-1 inline-flex items-center gap-1 text-xs text-primary">
                        <Pin className="h-3 w-3" /> Featured
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-3 w-3" /> {listing.views}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setModerateTarget({ id: listing._id, title: listing.title });
                          setModerateStatus(
                            listing.status === "approved" || listing.status === "active"
                              ? "rejected"
                              : "approved"
                          );
                          setIsFeatured(listing.isFeatured);
                        }}
                        className="gap-1"
                      >
                        {listing.status === "approved" || listing.status === "active"
                          ? "Reject"
                          : "Approve"}
                      </Button>
                      <Button
                        size="sm"
                        variant={listing.isFeatured ? "secondary" : "outline"}
                        onClick={() => {
                          setModerateTarget({ id: listing._id, title: listing.title });
                          setModerateStatus(
                            (listing.status as "approved" | "rejected") ?? "approved"
                          );
                          setIsFeatured(!listing.isFeatured);
                        }}
                        className="gap-1"
                      >
                        {listing.isFeatured ? "Unfeature" : "Feature"}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setDeleteTarget({ id: listing._id, title: listing.title });
                        }}
                        className="gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
        open={Boolean(moderateTarget)}
        title={moderateTarget ? `Moderate Listing: "${moderateTarget.title}"` : ""}
        description={
          moderateTarget
            ? `Set the listing status to "${moderateStatus}" and ${isFeatured ? "feature" : "unfeature"} it.`
            : ""
        }
        confirmLabel={moderating ? "Processing..." : "Update Listing"}
        loading={moderating}
        onConfirm={() =>
          moderateTarget && handleModerate(moderateTarget.id, moderateStatus, isFeatured)
        }
        onCancel={() => setModerateTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `Remove Listing: "${deleteTarget.title}"` : ""}
        description={
          deleteTarget
            ? "This will soft-delete the listing if it has existing orders (preserving order history), or permanently delete it if there are no orders."
            : ""
        }
        confirmLabel="Remove Listing"
        loading={deleting}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardShell>
  );
}

export default function ManageListingsPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <ManageListingsContent />
    </AuthGuard>
  );
}
