"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  FolderTree,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  User,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { NotificationsBell } from "@/components/dashboard/NotificationsBell";
import { Button } from "@/components/ui/button";
import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types";

interface SidebarLink {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const USER_LINKS: SidebarLink[] = [
  { label: "Overview", href: "/dashboard/user", icon: LayoutDashboard },
  { label: "My Orders", href: "/dashboard/user/orders", icon: ShoppingCart },
  { label: "My Reviews", href: "/dashboard/user/reviews", icon: Star },
  { label: "Wishlist", href: "/dashboard/user/wishlist", icon: Heart },
  { label: "Become a Seller", href: "/dashboard/user/become-seller", icon: Store },
  { label: "Profile Settings", href: "/dashboard/user/profile", icon: User },
];

const SELLER_LINKS: SidebarLink[] = [
  { label: "Overview", href: "/dashboard/seller", icon: LayoutDashboard },
  { label: "My Listings", href: "/dashboard/seller/listings", icon: Package },
  { label: "Create Listing", href: "/dashboard/seller/listings/create", icon: PlusCircle },
  { label: "My Sales", href: "/dashboard/seller/sales", icon: ShoppingBag },
  { label: "My Purchases", href: "/dashboard/seller/purchases", icon: ShoppingCart },
  { label: "Wishlist", href: "/dashboard/user/wishlist", icon: Heart },
  { label: "Profile Settings", href: "/dashboard/seller/profile", icon: User },
];

const ADMIN_LINKS: SidebarLink[] = [
  { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
  { label: "Manage Users", href: "/dashboard/admin/users", icon: Users },
  { label: "Manage Sellers", href: "/dashboard/admin/sellers", icon: Store },
  { label: "Manage Listings", href: "/dashboard/admin/listings", icon: Package },
  { label: "Manage Categories", href: "/dashboard/admin/categories", icon: FolderTree },
  { label: "Manage Orders", href: "/dashboard/admin/orders", icon: ShoppingBag },
  { label: "Manage Transactions", href: "/dashboard/admin/transactions", icon: Receipt },
  { label: "Manage Reviews", href: "/dashboard/admin/reviews", icon: Star },
];

interface DashboardShellProps {
  role: UserRole;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function DashboardShell({ role, title, subtitle, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const links = role === "seller" ? SELLER_LINKS : role === "admin" ? ADMIN_LINKS : USER_LINKS;

  const user = session?.user as
    | (Record<string, unknown> & { name: string; email: string; image?: string | null })
    | undefined;
  const profileImage = (user?.profileImage as string | undefined) || user?.image || null;

  const isActive = (href: string) => {
    if (href === `/dashboard/${role}`) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    await signOut();
    toast.success("Logged out successfully");
    router.push("/login");
    router.refresh();
  };

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-foreground">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-emerald-600 text-white">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <span>
              Bechedaw<span className="text-primary">.com</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Dashboard navigation" className="space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-accent text-accent-foreground font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0 text-primary" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Marketplace</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-muted/20">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 bg-card shadow-xl">{SidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-border bg-card px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden"
              aria-label="Open dashboard menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-muted-foreground sm:text-sm">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NotificationsBell />
          {user && (
            <div className="flex items-center gap-2.5 rounded-full border border-border bg-muted/40 py-1 pl-1.5 pr-3">
              {profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profileImage}
                  alt={user.name}
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                  {user.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold text-foreground">{user.name}</p>
                <p className="text-[11px] capitalize text-muted-foreground">{role}</p>
              </div>
            </div>
          )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
