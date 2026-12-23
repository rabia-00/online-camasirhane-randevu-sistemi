"use client";

import { useState } from "react";
import { Bell, Check, LoaderCircle } from "lucide-react";

import {
  loadMoreNotificationsAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
  refreshNotificationsAction,
} from "@/app/actions/notifications";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import type { getNotificationSnapshot } from "@/lib/notifications";

type Snapshot = Awaited<ReturnType<typeof getNotificationSnapshot>>;
type NotificationItem = Snapshot["notifications"][number];

function formatCreatedAt(value: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function NotificationCenter({ snapshot }: { snapshot: Snapshot }) {
  const [notifications, setNotifications] = useState(snapshot.notifications);
  const [unreadCount, setUnreadCount] = useState(snapshot.unreadCount);
  const [nextCursor, setNextCursor] = useState(snapshot.nextCursor);
  const [isOpen, setIsOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshNotifications() {
    setError(null);
    try {
      const current = await refreshNotificationsAction();
      setNotifications(current.notifications);
      setUnreadCount(current.unreadCount);
      setNextCursor(current.nextCursor);
    } catch (caughtError) {
      console.error("Could not refresh notifications.", caughtError);
      setError("Bildirimler yenilenemedi. Lütfen yeniden deneyin.");
    }
  }

  async function handleOpenChange(open: boolean) {
    setIsOpen(open);
    if (open) {
      await refreshNotifications();
    }
  }

  async function markAsRead(notification: NotificationItem) {
    setPending(true);
    setError(null);
    try {
      const result = await markNotificationReadAction(notification.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      if (result.updatedCount > 0) {
        const readAt = new Date().toISOString();
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, readAt } : item,
          ),
        );
        setUnreadCount((current) => Math.max(0, current - result.updatedCount));
      }
    } catch (caughtError) {
      console.error("Could not mark notification as read.", caughtError);
      setError(
        "Bildirim okundu olarak işaretlenemedi. Lütfen yeniden deneyin.",
      );
    } finally {
      setPending(false);
    }
  }

  async function markAllAsRead() {
    setPending(true);
    setError(null);
    try {
      await markAllNotificationsReadAction();
      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          readAt: notification.readAt ?? new Date().toISOString(),
        })),
      );
      setUnreadCount(0);
    } catch (caughtError) {
      console.error("Could not mark all notifications as read.", caughtError);
      setError(
        "Bildirimler okundu olarak işaretlenemedi. Lütfen yeniden deneyin.",
      );
    } finally {
      setPending(false);
    }
  }

  async function loadMore() {
    if (!nextCursor) return;
    setPending(true);
    setError(null);
    try {
      const result = await loadMoreNotificationsAction(nextCursor);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setNotifications((current) => [...current, ...result.notifications]);
      setNextCursor(result.nextCursor);
    } catch (caughtError) {
      console.error("Could not load more notifications.", caughtError);
      setError("Daha fazla bildirim yüklenemedi. Lütfen yeniden deneyin.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog onOpenChange={handleOpenChange} open={isOpen}>
      <DialogTrigger asChild>
        <Button
          aria-label={`Bildirimler, okunmamış: ${unreadCount}`}
          className="relative"
          size="icon"
          variant="ghost"
        >
          <Bell aria-hidden="true" className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs font-semibold text-destructive-foreground">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="left-auto right-0 top-0 h-dvh w-[min(100%-1rem,28rem)] max-w-none translate-x-0 translate-y-0 overflow-y-auto rounded-none p-0">
        <div className="flex min-h-full flex-col">
          <DialogHeader className="border-b p-6 pr-14 text-left">
            <div className="flex items-center justify-between gap-3">
              <DialogTitle>Bildirimler</DialogTitle>
              {unreadCount > 0 && (
                <Button
                  disabled={pending}
                  onClick={markAllAsRead}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Check aria-hidden="true" className="h-4 w-4" />
                  Tümünü okundu işaretle
                </Button>
              )}
            </div>
            <DialogDescription>
              {unreadCount} okunmamış bildiriminiz var.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p
              className="mx-5 mt-4 rounded-md border border-destructive/40 p-3 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}
          {notifications.length === 0 ? (
            <div className="m-5 rounded-lg border p-6 text-center">
              <Bell
                aria-hidden="true"
                className="mx-auto mb-3 h-8 w-8 text-muted-foreground"
              />
              <p className="font-medium">Henüz bildiriminiz yok.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Randevu ve kullanım güncellemeleri burada görünecek.
              </p>
            </div>
          ) : (
            <ul className="divide-y">
              {notifications.map((notification) => (
                <li
                  className={`p-5 ${notification.readAt ? "" : "bg-accent/40"}`}
                  key={notification.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-semibold">{notification.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {notification.message}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {formatCreatedAt(notification.createdAt)}
                      </p>
                    </div>
                    {!notification.readAt && (
                      <Button
                        aria-label={`${notification.title}: okundu olarak işaretle`}
                        disabled={pending}
                        onClick={() => markAsRead(notification)}
                        size="icon"
                        type="button"
                        variant="ghost"
                      >
                        <Check aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {nextCursor && (
            <div className="mt-auto border-t p-4">
              <Button
                className="w-full"
                disabled={pending}
                onClick={loadMore}
                type="button"
                variant="outline"
              >
                {pending ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                  />
                ) : null}
                Daha fazla bildirim yükle
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
