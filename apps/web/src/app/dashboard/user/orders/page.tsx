"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OrdersListView } from "@/components/dashboard/OrdersListView";

export default function UserOrdersPage() {
  return (
    <AuthGuard allowedRoles={["user"]}>
      <DashboardShell
        role="user"
        title="My Orders"
        subtitle="View your order statuses, receipts, delivery confirmations, and reviews."
      >
        <OrdersListView />
      </DashboardShell>
    </AuthGuard>
  );
}
