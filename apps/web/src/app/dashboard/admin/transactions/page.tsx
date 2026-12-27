"use client";

import { useEffect, useState } from "react";
import { Receipt, Wallet, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { formatCurrency } from "@/components/dashboard/OrdersListView";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api-client";

interface AdminTransaction {
  _id: string;
  transactionId: string;
  amount: number;
  method: string;
  status: string;
  createdAt: string;
  orderId?: {
    _id?: string;
    buyerId?: { name?: string; email?: string } | null;
    sellerId?: { name?: string; email?: string; businessName?: string } | null;
  } | null;
}

interface TransactionsResponse {
  totalRevenue: number;
  transactions: AdminTransaction[];
}

function ManageTransactionsContent() {
  const [data, setData] = useState<TransactionsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiRequest<TransactionsResponse>("/api/admin/transactions");
        setData(res.data ?? null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load transactions");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const statusVariant = (status: string) => {
    switch (status) {
      case "paid": return "default";
      case "pending": return "secondary";
      case "failed": return "destructive";
      case "refunded": return "destructive";
      default: return "outline";
    }
  };

  return (
    <DashboardShell
      role="admin"
      title="Manage Transactions"
      subtitle="View all payment transactions and monitor platform-wide revenue."
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <span className="text-sm font-medium text-muted-foreground">Total Transactions</span>
              <p className="mt-3 text-2xl font-bold text-foreground">
                {data?.transactions.length ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <span className="text-sm font-medium text-muted-foreground">Paid Transactions</span>
              <p className="mt-3 text-2xl font-bold text-foreground">
                {data?.transactions.filter((t) => t.status === "paid").length ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <span className="text-sm font-medium text-muted-foreground">Failed Transactions</span>
              <p className="mt-3 text-2xl font-bold text-foreground">
                {data?.transactions.filter((t) => t.status === "failed").length ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
              <span className="text-sm font-medium text-muted-foreground">Platform Revenue</span>
              <p className="mt-3 text-2xl font-bold text-foreground">
                {formatCurrency(data?.totalRevenue ?? 0)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card shadow-xs">
            <div className="px-6 py-4 border-b border-border">
              <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Receipt className="h-4 w-4" /> All Transactions
              </h2>
            </div>
            {data?.transactions.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-muted-foreground">
                <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                <p>No transactions recorded yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Transaction ID</th>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Buyer</th>
                      <th className="px-4 py-3">Seller</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.transactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-muted/30">
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {tx.transactionId.slice(-12)}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          #{tx.orderId?._id?.toString().slice(-8) ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {tx.orderId?.buyerId?.name || tx.orderId?.buyerId?.email || "—"}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {tx.orderId?.sellerId?.businessName || tx.orderId?.sellerId?.name || "—"}
                        </td>
                        <td className="px-4 py-3 font-semibold">{formatCurrency(tx.amount)}</td>
                        <td className="px-4 py-3 text-muted-foreground capitalize">
                          {tx.method}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={statusVariant(tx.status)} className="capitalize">
                            {tx.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {new Date(tx.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function ManageTransactionsPage() {
  return (
    <AuthGuard allowedRoles={["admin"]}>
      <ManageTransactionsContent />
    </AuthGuard>
  );
}
