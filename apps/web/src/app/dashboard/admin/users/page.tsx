"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, ShieldAlert, Users } from "lucide-react";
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

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  sellerStatus?: string | null;
  isBanned: boolean;
  createdAt: string;
}

interface UserDetails {
  user: AdminUser & { wishlist?: string[]; phone?: string; address?: string };
  orders: Array<{
    _id: string;
    amount: number;
    status: string;
    paymentStatus: string;
    listingId?: { title?: string } | null;
  }>;
}

function ManageUsersContent() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserDetails | null>(null);
  const [banTarget, setBanTarget] = useState<{ id: string; name: string } | null>(null);
  const [promoteTarget, setPromoteTarget] = useState<{ id: string; name: string } | null>(null);
  const [banning, setBanning] = useState(false);
  const [promoting, setPromoting] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const res = await apiRequest<AdminUser[]>(
        `/api/admin/users?q=${encodeURIComponent(search)}`
      );
      setUsers(res.data ?? []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleViewDetails = async (id: string) => {
    try {
      const res = await apiRequest<UserDetails>(`/api/admin/users/${id}/details`);
      setSelectedUser(res.data ?? null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load user details");
    }
  };

  const handleBan = async (id: string, name: string, isCurrentlyBanned: boolean) => {
    setBanning(true);
    try {
      await apiRequest(`/api/admin/users/${id}/ban`, { method: "PATCH" });
      toast.success(isCurrentlyBanned ? "User unbanned" : "User banned");
      void loadUsers();
      if (selectedUser?.user._id === id) {
        await handleViewDetails(id);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update ban status");
    } finally {
      setBanning(false);
    }
  };

  const handlePromote = async (id: string, name: string) => {
    setPromoting(true);
    try {
      await apiRequest(`/api/admin/users/${id}/promote`, { method: "PATCH" });
      toast.success(`Promoted ${name} to seller`);
      setPromoteTarget(null);
      void loadUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to promote user");
    } finally {
      setPromoting(false);
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Manage Users"
      subtitle="View, search, ban/unban, and promote user accounts."
    >
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="flex w-full sm:w-auto items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-64"
          />
        </div>
        <div className="flex gap-2">
          {banTarget && (
          <Button
            onClick={() => handleBan(banTarget.id, banTarget.name, false)}
            disabled={banning}
          >
            {banning ? "Processing..." : "Confirm Ban"}
          </Button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : users.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <Users className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h2 className="text-lg font-semibold text-foreground">No users found</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            No user accounts match your search.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-xs">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((user) => (
                <tr key={user._id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {user.name}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{user.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize">
                      {user.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {user.isBanned ? (
                      <Badge variant="destructive" className="capitalize">
                        banned
                      </Badge>
                    ) : user.role === "seller" && user.sellerStatus === "pending" ? (
                      <Badge variant="secondary" className="capitalize">
                        seller pending
                      </Badge>
                    ) : (
                      <Badge variant="default" className="capitalize">
                        active
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewDetails(user._id)}
                        className="gap-1"
                      >
                        <ShieldAlert className="h-3.5 w-3.5" /> Details
                      </Button>
                      {user.isBanned ? (
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => {
                            setBanTarget({ id: user._id, name: user.name });
                          }}
                          className="gap-1"
                        >
                          Unban
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            setBanTarget({ id: user._id, name: user.name });
                          }}
                          className="gap-1"
                        >
                          Ban
                        </Button>
                      )}
                      {user.role === "user" && !user.isBanned && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setPromoteTarget({ id: user._id, name: user.name });
                          }}
                          className="gap-1"
                        >
                          Promote to Seller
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

      <ConfirmDialog
        open={Boolean(banTarget)}
        title={banTarget ? `Ban "${banTarget.name}"` : ""}
        description={
          banTarget
            ? `This will ${banTarget && users.find((u) => u._id === banTarget.id)?.isBanned ? "unban" : "ban"} this user account. Banned users cannot log in or perform protected actions.`
            : ""
        }
        confirmLabel={banTarget ? (users.find((u) => u._id === banTarget.id)?.isBanned ? "Unban User" : "Ban User") : "Confirm"}
        loading={banning}
        onConfirm={() =>
          banTarget &&
          handleBan(banTarget.id, banTarget.name, users.find((u) => u._id === banTarget.id)!.isBanned)
        }
        onCancel={() => setBanTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(promoteTarget)}
        title={promoteTarget ? `Promote "${promoteTarget.name}" to Seller` : ""}
        description={
          promoteTarget
            ? "This will change the user's role to seller with approved status, allowing them to create listings."
            : ""
        }
        confirmLabel="Promote to Seller"
        loading={promoting}
        onConfirm={() => promoteTarget && handlePromote(promoteTarget.id, promoteTarget.name)}
        onCancel={() => setPromoteTarget(null)}
      />

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSelectedUser(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-2xl bg-card rounded-xl border border-border shadow-xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-foreground">
                User Details: {selectedUser.user.name}
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedUser(null)}
              >
                Close
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Email</p>
                <p className="text-sm text-foreground">{selectedUser.user.email}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Role</p>
                <p className="text-sm text-foreground capitalize">
                  {selectedUser.user.role}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Seller Status</p>
                <p className="text-sm text-foreground capitalize">
                  {selectedUser.user.sellerStatus ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Banned</p>
                <p className="text-sm text-foreground">
                  {selectedUser.user.isBanned ? "Yes" : "No"}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Phone</p>
                <p className="text-sm text-foreground">
                  {selectedUser.user.phone ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase">Address</p>
                <p className="text-sm text-foreground">
                  {selectedUser.user.address ?? "—"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase">Wishlist</p>
                <p className="text-sm text-foreground">
                  {(selectedUser.user.wishlist?.length ?? 0)} saved items
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-4">
              <h4 className="mb-3 text-sm font-semibold text-foreground">Order History</h4>
              {selectedUser.orders.length === 0 ? (
                <p className="text-sm text-muted-foreground">No orders placed.</p>
              ) : (
                <div className="space-y-3">
                  {selectedUser.orders.map((order) => (
                    <div key={order._id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/70 p-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {order.listingId?.title ?? "Deleted Listing"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(order.amount)}
                        </p>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {order.status} • {order.paymentStatus}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function ManageUsersPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <ManageUsersContent />
    </AuthGuard>
  );
}
