import type { UserRole } from "@/types";

export interface NavLinkItem {
  label: string;
  href: string;
}

export const MAIN_NAV_LINKS: NavLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Browse Listings", href: "/listings" },
  { label: "Categories", href: "/categories" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const getDashboardHref = (role: UserRole): string => {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller") return "/dashboard/seller";
  return "/dashboard/user";
};

export const getOrdersHref = (role: UserRole): string => {
  if (role === "admin") return "/dashboard/admin/orders";
  if (role === "seller") return "/dashboard/seller/purchases";
  return "/dashboard/user/orders";
};

export const getProfileHref = (role: UserRole): string => {
  if (role === "seller") return "/dashboard/seller/profile";
  if (role === "admin") return "/dashboard/admin";
  return "/dashboard/user/profile";
};
