"use server";

import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import {
  getNotificationPage,
  getNotificationSnapshot,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  processReservationNotifications,
} from "@/lib/notifications";
import {
  pushEndpointSchema,
  pushSubscriptionSchema,
} from "@/lib/push-subscription-schema";
import { getWebPushConfiguration } from "@/lib/web-push";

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
  await processReservationNotifications();
  return getNotificationSnapshot(userId);
}

export async function savePushSubscriptionAction(input: unknown) {
  const userId = await requireUserId();
  const parsed = pushSubscriptionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: "Push abonelik bilgisi geçersiz.",
    } as const;
  }

  const configuration = getWebPushConfiguration();
  if (!configuration) {
    return {
      success: false,
      error: "Push bildirimleri sunucuda yapılandırılmamış.",
    } as const;
  }

  const { endpoint, keys } = parsed.data;
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    create: {
      userId,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
    },
    update: {
      userId,
      p256dh: keys.p256dh,
      auth: keys.auth,
    },
  });

  return { success: true } as const;
}

export async function removePushSubscriptionAction(input: unknown) {
  const userId = await requireUserId();
  const parsed = pushEndpointSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Push abonelik adresi geçersiz." } as const;
  }

  await prisma.pushSubscription.deleteMany({
    where: { userId, endpoint: parsed.data },
  });
  return { success: true } as const;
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
