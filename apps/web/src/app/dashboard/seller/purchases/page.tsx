"use client";

import { AuthGuard } from "@/components/auth/AuthGuard";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { OrdersListView } from "@/components/dashboard/OrdersListView";

export default function SellerPurchasesPage() {
  return (
    <AuthGuard allowedRoles={["seller"]} requireApprovedSeller>
      <DashboardShell
        role="seller"
        title="My Purchases"
        subtitle="Orders you placed on Bechedaw.com as a buyer."
      >
        <OrdersListView />
      </DashboardShell>
    </AuthGuard>
  );
}
