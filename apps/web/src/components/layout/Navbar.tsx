"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  ShoppingCart,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  getDashboardHref,
  getOrdersHref,
  getProfileHref,
  MAIN_NAV_LINKS,
} from "@/constants/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import type { NavbarUser, SellerStatus, UserRole } from "@/types";

interface NavbarProps {
  user?: NavbarUser | null;
  onLogout?: () => Promise<void> | void;
}

const getInitials = (name: string): string => {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
};

const getRoleLabel = (role: NavbarUser["role"]): string => {
  if (role === "admin") return "Admin";
  if (role === "seller") return "Seller";
  return "Buyer";
};

export function Navbar({ user: userProp, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();

  const sessionUser = session?.user as
    | (Record<string, unknown> & {
        id: string;
        name: string;
        email: string;
        image?: string | null;
      })
    | undefined;

  const user: NavbarUser | null =
    userProp !== undefined
      ? userProp
      : sessionUser
        ? {
            id: sessionUser.id,
            name: sessionUser.name,
            email: sessionUser.email,
            profileImage:
              (sessionUser.profileImage as string | undefined) || sessionUser.image || null,
            role: ((sessionUser.role as UserRole | undefined) ?? "user"),
            sellerStatus: (sessionUser.sellerStatus as SellerStatus | undefined) ?? null,
          }
        : null;

  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/listings?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/listings");
    }
  };

  const handleLogoutClick = async () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    if (onLogout) {
      await onLogout();
      return;
    }
    await signOut();
    toast.success("Logged out successfully");
    router.push("/login");
    router.refresh();
  };

  const isActiveLink = (href: string): boolean => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:gap-6 lg:px-8">
        {/* Logo & Website Name */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-foreground"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-sm">
            <ShoppingBag className="h-5 w-5" />
          </span>
          <span>
            Bechedaw<span className="text-primary">.com</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {MAIN_NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActiveLink(link.href)
                  ? "bg-accent text-accent-foreground font-semibold"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Tablet & Desktop Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="hidden flex-1 items-center sm:flex sm:max-w-xs md:max-w-sm lg:max-w-xs"
        >
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search pre-owned goods..."
              aria-label="Search products"
              className="rounded-full border-border/80 bg-muted/60 pl-9 pr-4 focus-visible:bg-card"
            />
          </div>
        </form>

        {/* Desktop Auth / Profile Menu */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {!user ? (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm" className="text-foreground hover:bg-muted">
                  Login
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm" className="rounded-lg shadow-xs">
                  Register
                </Button>
              </Link>
            </>
          ) : (
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-border bg-card p-1 pr-3 text-sm font-medium shadow-2xs transition-colors hover:border-primary/40 hover:bg-accent/50"
              >
                {user.profileImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/20"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {getInitials(user.name)}
                  </span>
                )}
                <span className="max-w-[120px] truncate">{user.name}</span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-muted-foreground transition-transform duration-200",
                    dropdownOpen && "rotate-180 text-primary"
                  )}
                />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  aria-label="User menu"
                  className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-card p-1.5 text-card-foreground shadow-xl"
                >
                  <div className="mb-1 flex items-center justify-between gap-2 border-b border-border px-2.5 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                      {getRoleLabel(user.role)}
                    </span>
                  </div>

                  <Link
                    href={getDashboardHref(user.role)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <LayoutDashboard className="h-4 w-4 text-primary" />
                    <span>Dashboard</span>
                  </Link>

                  {user.role === "seller" && (
                    <Link
                      href="/dashboard/seller/listings"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                    >
                      <Package className="h-4 w-4 text-primary" />
                      <span>My Listings</span>
                    </Link>
                  )}

                  <Link
                    href={getOrdersHref(user.role)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <ShoppingCart className="h-4 w-4 text-primary" />
                    <span>My Orders</span>
                  </Link>

                  <Link
                    href={getProfileHref(user.role)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    <Settings className="h-4 w-4 text-primary" />
                    <span>Profile Settings</span>
                  </Link>

                  <div className="my-1 border-t border-border" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogoutClick}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile & Tablet Hamburger Button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-card text-foreground transition-colors hover:border-primary/40 hover:bg-accent lg:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile & Tablet Drawer Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-border bg-card px-4 pb-6 pt-4 shadow-lg lg:hidden">
          {/* Mobile Search Bar (hidden on sm+ because it's already in the header) */}
          <form onSubmit={handleSearchSubmit} role="search" className="mb-4 sm:hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search pre-owned goods..."
                aria-label="Search products"
                className="h-10 rounded-full border-border/80 bg-muted/60 pl-9"
              />
            </div>
          </form>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {MAIN_NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActiveLink(link.href)
                    ? "bg-accent text-accent-foreground font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-border pt-4">
            {!user ? (
              <div className="grid grid-cols-2 gap-2.5 sm:max-w-xs">
                <Link href="/login" className="w-full">
                  <Button variant="outline" className="h-10 w-full">
                    Login
                  </Button>
                </Link>
                <Link href="/register" className="w-full">
                  <Button className="h-10 w-full">Register</Button>
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                <div className="mb-2 flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {user.profileImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.profileImage}
                        alt={user.name}
                        className="h-9 w-9 rounded-full object-cover ring-2 ring-primary/20"
                      />
                    ) : (
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                        {getInitials(user.name)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                    {getRoleLabel(user.role)}
                  </span>
                </div>

                <Link
                  href={getDashboardHref(user.role)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                >
                  <LayoutDashboard className="h-4 w-4 text-primary" />
                  <span>Dashboard</span>
                </Link>

                {user.role === "seller" && (
                  <Link
                    href="/dashboard/seller/listings"
                    className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                  >
                    <Package className="h-4 w-4 text-primary" />
                    <span>My Listings</span>
                  </Link>
                )}

                <Link
                  href={getOrdersHref(user.role)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                >
                  <ShoppingCart className="h-4 w-4 text-primary" />
                  <span>My Orders</span>
                </Link>

                <Link
                  href={getProfileHref(user.role)}
                  className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                >
                  <Settings className="h-4 w-4 text-primary" />
                  <span>Profile Settings</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="mt-1 flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
