"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, ShieldAlert, Store, Clock } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface AdminSeller {
  _id: string;
  name: string;
  email: string;
  sellerStatus: "pending" | "approved" | "rejected";
  isBanned: boolean;
  businessName?: string;
  businessDescription?: string;
  createdAt: string;
}

interface SellerApplication {
  _id: string;
  businessName: string;
  businessDescription: string;
  nidOrDocument: string;
  status: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt: string;
  userId: {
    name: string;
    email: string;
  };
}

function ManageSellersContent() {
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [applications, setApplications] = useState<SellerApplication[]>([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "">("");
  const [search, setSearch] = useState("");
  const [suspendTarget, setSuspendTarget] = useState<{ id: string; name: string; isBanned: boolean } | null>(null);
  const [appReviewTarget, setAppReviewTarget] = useState<SellerApplication | null>(null);
  const [appReviewStatus, setAppReviewStatus] = useState<"approved" | "rejected">("approved");
  const [rejectionReason, setRejectionReason] = useState("");
  const [suspending, setSuspending] = useState(false);
  const [reviewingApp, setReviewingApp] = useState(false);

  const loadSellers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<AdminSeller[]>("/api/admin/sellers");
      setSellers(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load sellers");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadApplications = useCallback(async () => {
    try {
      const res = await apiRequest<SellerApplication[]>(
        "/api/seller-applications/"
      );
      setApplications(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load seller applications");
    } finally {
      setAppsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSellers();
    void loadApplications();
  }, [loadSellers, loadApplications]);

  const handleSuspend = async (id: string, name: string, isCurrentlyBanned: boolean) => {
    setSuspending(true);
    try {
      await apiRequest(`/api/admin/sellers/${id}/suspend`, { method: "PATCH" });
      toast.success(isCurrentlyBanned ? "Seller reinstated" : "Seller suspended");
      void loadSellers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update seller status");
    } finally {
      setSuspending(false);
    }
  };

  const handleSellerStatus = async (id: string, sellerStatus: "approved" | "rejected") => {
    try {
      await apiRequest(`/api/admin/sellers/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ sellerStatus }),
      });
      toast.success(sellerStatus === "approved" ? "Seller approved" : "Seller rejected");
      void loadSellers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update seller status");
    }
  };

  const handleReviewApplication = async (appId: string, status: "approved" | "rejected", reason: string) => {
    setReviewingApp(true);
    try {
      await apiRequest(`/api/seller-applications/${appId}/review`, {
        method: "PATCH",
        body: JSON.stringify({ status, rejectionReason: reason }),
      });
      toast.success(`Seller application ${status}`);
      setAppReviewTarget(null);
      void loadApplications();
      void loadSellers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to review application");
    } finally {
      setReviewingApp(false);
    }
  };

  const filteredSellers = sellers.filter((s) => {
    if (filter && s.sellerStatus !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.businessName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingApps = applications.filter((a) => a.status === "pending");
  // Directly registered sellers are pending without an application record,
  // so the header count must include them too.
  const pendingDirectSellers = sellers.filter(
    (s) => s.sellerStatus === "pending"
  );
  const pendingTotal = pendingApps.length + pendingDirectSellers.length;

  return (
    <DashboardShell
      role="admin"
      title="Manage Sellers"
      subtitle="Review seller applications, approve/reject sellers, and manage seller accounts."
    >
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="flex w-full sm:w-auto items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search sellers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
        </div>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant={filter === "" ? "default" : "outline"}
            onClick={() => setFilter("")}
          >
            All
          </Button>
          <Button
            size="sm"
            variant={filter === "pending" ? "default" : "outline"}
            onClick={() => setFilter("pending")}
          >
            Pending
          </Button>
          <Button
            size="sm"
            variant={filter === "approved" ? "default" : "outline"}
            onClick={() => setFilter("approved")}
          >
            Approved
          </Button>
          <Button
            size="sm"
            variant={filter === "rejected" ? "default" : "outline"}
            onClick={() => setFilter("rejected")}
          >
            Rejected
          </Button>
        </div>
      </div>

      {/* Pending Seller Applications */}
      <section className="mb-8 rounded-xl border border-border bg-card shadow-xs">
        <div className="px-6 py-4 border-b border-border">
          <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
            <Clock className="h-4 w-4" /> Pending Seller Applications
            <span className="ml-auto text-xs font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
              {loading ? "…" : pendingTotal}
            </span>
          </h2>
        </div>
        {appsLoading || loading ? (
          <div className="px-6 py-8 text-center text-sm text-muted-foreground">Loading…</div>
        ) : pendingApps.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-muted-foreground">
            {pendingDirectSellers.length > 0
              ? "No pending applications. Pending sellers are in the table below."
              : "No pending seller applications."}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {pendingApps.map((app) => (
              <div key={app._id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-foreground">{app.businessName}</p>
                  <p className="text-sm text-muted-foreground">
                    {app.userId.name} • {app.userId.email}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground truncate max-w-xs">
                    {app.businessDescription}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="default"
                    onClick={() => {
                      setAppReviewTarget(app);
                      setAppReviewStatus("approved");
                      setRejectionReason("");
                    }}
                    className="gap-1"
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setAppReviewTarget(app);
                      setAppReviewStatus("rejected");
                      setRejectionReason("");
                    }}
                    className="gap-1"
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Seller List */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : filteredSellers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <Store className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">No sellers found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No seller accounts match your filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Business Name</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredSellers.map((seller) => (
                <tr key={seller._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {seller.businessName ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {seller.name} ({seller.email})
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        seller.sellerStatus === "approved"
                          ? "default"
                          : seller.sellerStatus === "rejected"
                          ? "destructive"
                          : "secondary"
                      }
                      className="capitalize"
                    >
                      {seller.sellerStatus}
                    </Badge>
                    {seller.isBanned && (
                      <span className="ml-1 inline-flex items-center gap-1 text-xs text-destructive">
                        <ShieldAlert className="h-3 w-3" /> Banned
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(seller.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      {seller.sellerStatus === "pending" && (
                        <>
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => void handleSellerStatus(seller._id, "approved")}
                            className="gap-1"
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handleSellerStatus(seller._id, "rejected")}
                            className="gap-1"
                          >
                            Reject
                          </Button>
                        </>
                      )}
                      {seller.isBanned ? (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => {
                            setSuspendTarget({ id: seller._id, name: seller.name, isBanned: true });
                          }}
                          className="gap-1"
                        >
                          Reinstate
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setSuspendTarget({ id: seller._id, name: seller.name, isBanned: false });
                          }}
                          className="gap-1"
                        >
                          Suspend
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Suspend/Reinstate Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(suspendTarget)}
        title={
          suspendTarget
            ? `${suspendTarget.isBanned ? "Reinstate" : "Suspend"} "${suspendTarget.name}"`
            : ""
        }
        description={
          suspendTarget
            ? `This will ${suspendTarget.isBanned ? "reinstate" : "suspend"} this seller account. ${suspendTarget.isBanned ? "The seller will be able to create and manage listings again." : "The seller will not be able to create or manage listings while suspended."}`
            : ""
        }
        confirmLabel={
          suspendTarget
            ? `${suspendTarget.isBanned ? "Reinstate Seller" : "Suspend Seller"}`
            : "Confirm"
        }
        loading={suspending}
        onConfirm={() =>
          suspendTarget && handleSuspend(suspendTarget.id, suspendTarget.name, suspendTarget.isBanned)
        }
        onCancel={() => setSuspendTarget(null)}
      />

      {/* Application Review Dialog */}
      {appReviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setAppReviewTarget(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md bg-card rounded-xl border border-border shadow-xl p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">
              Review Application: {appReviewTarget.businessName}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              {appReviewTarget.userId.name} • {appReviewTarget.userId.email}
            </p>

            <div className="space-y-3 mb-6">
              <label className="text-sm font-medium text-foreground">Decision</label>
              <div className="flex gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="appDecision"
                    value="approved"
                    checked={appReviewStatus === "approved"}
                    onChange={() => setAppReviewStatus("approved")}
                    className="accent-primary"
                  />
                  Approve
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="appDecision"
                    value="rejected"
                    checked={appReviewStatus === "rejected"}
                    onChange={() => setAppReviewStatus("rejected")}
                    className="accent-destructive"
                  />
                  Reject
                </label>
              </div>
            </div>

            {appReviewStatus === "rejected" && (
              <div className="mb-6">
                <label className="mb-1 block text-sm font-medium text-foreground">
                  Rejection Reason (optional)
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  placeholder="Explain why the application was rejected..."
                />
              </div>
            )}

            <div className="flex justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAppReviewTarget(null)}
                disabled={reviewingApp}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() =>
                  appReviewTarget &&
                  handleReviewApplication(appReviewTarget._id, appReviewStatus, rejectionReason)
                }
                disabled={reviewingApp}
              >
                {reviewingApp ? "Processing..." : "Review Application"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function ManageSellersPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <ManageSellersContent />
    </AuthGuard>
  );
}
