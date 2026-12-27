"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api-client";
import { useSession } from "@/lib/auth-client";
import { wishlistIds } from "@/lib/marketplace";

/**
 * Wishlist state for public pages. Loads the signed-in user's wishlist ids
 * and toggles items via /api/users/me/wishlist. Unauthenticated toggles
 * toast and redirect to login with a callback to the current page.
 */
export function useWishlist() {
  const router = useRouter();
  const { data: session } = useSession();
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [pendingId, setPendingId] = useState<string | null>(null);
  const isAuthenticated = Boolean(session?.user);

  useEffect(() => {
    if (!isAuthenticated) {
      setIds(new Set());
      return;
    }
    let active = true;
    apiRequest<unknown>("/api/users/me/wishlist")
      .then((res) => {
        if (active) setIds(new Set(wishlistIds(res.data)));
      })
      .catch(() => {
        // Wishlist is non-critical on public pages; hearts just start empty.
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const toggle = useCallback(
    async (listingId: string) => {
      if (!isAuthenticated) {
        toast.info("Please log in to save items to your wishlist.");
        const callback = `${window.location.pathname}${window.location.search}`;
        router.push(`/login?callbackUrl=${encodeURIComponent(callback)}`);
        return;
      }
      if (pendingId) return;
      const wasWishlisted = ids.has(listingId);
      setPendingId(listingId);
      // Optimistic update, rolled back on failure.
      setIds((prev) => {
        const next = new Set(prev);
        if (wasWishlisted) next.delete(listingId);
        else next.add(listingId);
        return next;
      });
      try {
        if (wasWishlisted) {
          await apiRequest(`/api/users/me/wishlist/${listingId}`, { method: "DELETE" });
          toast.success("Removed from your wishlist.");
        } else {
          await apiRequest("/api/users/me/wishlist", {
            method: "POST",
            body: JSON.stringify({ listingId }),
          });
          toast.success("Saved to your wishlist.");
        }
      } catch (error) {
        setIds((prev) => {
          const next = new Set(prev);
          if (wasWishlisted) next.add(listingId);
          else next.delete(listingId);
          return next;
        });
        toast.error(error instanceof Error ? error.message : "Could not update your wishlist.");
      } finally {
        setPendingId(null);
      }
    },
    [ids, isAuthenticated, pendingId, router]
  );

  return { wishlistIds: ids, toggleWishlist: toggle, pendingWishlistId: pendingId, isAuthenticated };
}
