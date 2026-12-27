"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";
import { cn } from "@/lib/utils";

export interface DashboardNotification {
  _id: string;
  title: string;
  message: string;
  type?: string;
  isRead: boolean;
  link?: string | null;
  createdAt: string;
}

type NotificationsPayload =
  | DashboardNotification[]
  | { notifications?: DashboardNotification[]; unreadCount?: number };

function normalize(payload: NotificationsPayload | undefined): DashboardNotification[] {
  if (Array.isArray(payload)) return payload;
  return payload?.notifications ?? [];
}

/**
 * Header bell: fetches once on mount (no polling). Hides itself entirely if
 * the notifications API is unavailable (e.g. 404) so dashboards stay clean.
 */
export function NotificationsBell() {
  const router = useRouter();
  const [available, setAvailable] = useState(true);
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<DashboardNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await apiRequest<NotificationsPayload>("/api/notifications");
        if (!active) return;
        const list = normalize(res.data);
        setNotifications(list);
        const payload = res.data;
        setUnreadCount(
          !Array.isArray(payload) && typeof payload?.unreadCount === "number"
            ? payload.unreadCount
            : list.filter((n) => !n.isRead).length
        );
      } catch {
        if (active) setAvailable(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onClickOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  if (!available) return null;

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      await apiRequest("/api/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark notifications read");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleNotificationClick = async (notification: DashboardNotification) => {
    if (!notification.isRead) {
      // Optimistic update; failure just leaves it unread server-side.
      setNotifications((prev) =>
        prev.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await apiRequest(`/api/notifications/${notification._id}/read`, { method: "PATCH" });
      } catch {
        // Non-blocking: navigation should still happen.
      }
    }
    if (notification.link) {
      setOpen(false);
      router.push(notification.link);
    }
  };

  return (
    <div ref={panelRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        aria-expanded={open}
        className="relative"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-border bg-card shadow-xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleMarkAllRead}
                disabled={markingAll}
                className="gap-1 text-xs"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {markingAll ? "Marking..." : "Mark all read"}
              </Button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No notifications yet.
            </p>
          ) : (
            <ul className="max-h-96 divide-y divide-border overflow-y-auto">
              {notifications.map((notification) => (
                <li key={notification._id}>
                  <button
                    type="button"
                    onClick={() => void handleNotificationClick(notification)}
                    className={cn(
                      "block w-full px-4 py-3 text-left transition-colors hover:bg-muted/50",
                      !notification.isRead && "bg-accent/40"
                    )}
                  >
                    <span className="flex items-start gap-2">
                      {!notification.isRead && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {notification.title}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                          {notification.message}
                        </span>
                        <span className="mt-1 block text-[11px] text-muted-foreground">
                          {new Date(notification.createdAt).toLocaleString()}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
