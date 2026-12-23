"use server";

import { z } from "zod";

import { auth } from "@/auth";
import {
  getNotificationPage,
  getNotificationSnapshot,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/lib/notifications";

const notificationIdSchema = z.string().min(1).max(64);
const notificationCursorSchema = z.object({
  id: z.string().min(1).max(64),
  createdAt: z.iso.datetime(),
});

async function requireUserId() {
  const session = await auth();
  if (!session?.user) {
    throw new Error("Oturum açmanız gerekiyor.");
  }
  return session.user.id;
}

export async function refreshNotificationsAction() {
  const userId = await requireUserId();
  return getNotificationSnapshot(userId);
}

export async function loadMoreNotificationsAction(input: unknown) {
  const userId = await requireUserId();
  const parsed = notificationCursorSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Bildirim sayfası bilgisi geçersiz.",
    } as const;
  }

  return {
    success: true,
    ...(await getNotificationPage(userId, {
      id: parsed.data.id,
      createdAt: new Date(parsed.data.createdAt),
    })),
  } as const;
}

export async function markNotificationReadAction(input: unknown) {
  const userId = await requireUserId();
  const parsed = notificationIdSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Bildirim seçimi geçersiz." } as const;
  }

  const result = await markNotificationAsRead(userId, parsed.data);
  return { success: true, updatedCount: result.count } as const;
}

export async function markAllNotificationsReadAction() {
  const userId = await requireUserId();
  const result = await markAllNotificationsAsRead(userId);
  return { success: true, updatedCount: result.count } as const;
}
