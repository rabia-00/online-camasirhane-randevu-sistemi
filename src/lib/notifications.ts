import { NotificationType } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { sendWebPushToUser } from "@/lib/web-push";

export const NOTIFICATION_PAGE_SIZE = 20;

export type NotificationCursor = {
  id: string;
  createdAt: Date;
};

export type NotificationItem = {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
};

function serializeNotification({
  id,
  type,
  title,
  message,
  createdAt,
  readAt,
}: {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: Date;
  readAt: Date | null;
}): NotificationItem {
  return {
    id,
    type,
    title,
    message,
    createdAt: createdAt.toISOString(),
    readAt: readAt?.toISOString() ?? null,
  };
}

export async function getNotificationPage(
  userId: string,
  cursor?: NotificationCursor,
) {
  const notifications = await prisma.notification.findMany({
    where: {
      userId,
      ...(cursor
        ? {
            OR: [
              { createdAt: { lt: cursor.createdAt } },
              { createdAt: cursor.createdAt, id: { lt: cursor.id } },
            ],
          }
        : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: NOTIFICATION_PAGE_SIZE + 1,
    select: {
      id: true,
      type: true,
      title: true,
      message: true,
      createdAt: true,
      readAt: true,
    },
  });
  const hasMore = notifications.length > NOTIFICATION_PAGE_SIZE;
  const page = notifications.slice(0, NOTIFICATION_PAGE_SIZE);
  const lastNotification = page.at(-1);

  return {
    notifications: page.map(serializeNotification),
    nextCursor:
      hasMore && lastNotification
        ? {
            id: lastNotification.id,
            createdAt: lastNotification.createdAt.toISOString(),
          }
        : null,
  };
}

export async function getNotificationSnapshot(userId: string) {
  const [page, unreadCount] = await Promise.all([
    getNotificationPage(userId),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { ...page, unreadCount };
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string,
) {
  return prisma.notification.updateMany({
    where: { id: notificationId, userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function markAllNotificationsAsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}

const REMINDER_WINDOW_MILLISECONDS = 15 * 60_000;
const NOTIFICATION_BATCH_SIZE = 500;

type ReservationNotificationRow = {
  id: string;
  userId: string;
  machine: { name: string; code: string };
};

export async function processReservationNotifications(now = new Date()) {
  const result = await prisma.$transaction(async (transaction) => {
    const reminderCandidates: ReservationNotificationRow[] =
      await transaction.reservation.findMany({
        where: {
          status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
          checkedInAt: null,
          notifications: {
            none: { type: NotificationType.RESERVATION_REMINDER },
          },
          startTime: {
            gt: now,
            lte: new Date(now.getTime() + REMINDER_WINDOW_MILLISECONDS),
          },
        },
        orderBy: [{ startTime: "asc" }, { id: "asc" }],
        take: NOTIFICATION_BATCH_SIZE,
        select: {
          id: true,
          userId: true,
          machine: { select: { name: true, code: true } },
        },
      });

    const reminders = await transaction.notification.createManyAndReturn({
      data: reminderCandidates.map((reservation) => ({
        userId: reservation.userId,
        reservationId: reservation.id,
        type: NotificationType.RESERVATION_REMINDER,
        eventKey: `${reservation.id}:RESERVATION_REMINDER`,
        title: "Randevu hatırlatması",
        message: `${reservation.machine.name} (${reservation.machine.code}) randevunuz 15 dakika içinde başlayacak.`,
      })),
      skipDuplicates: true,
      select: { userId: true, title: true, message: true },
    });

    const completionCandidates: ReservationNotificationRow[] =
      await transaction.reservation.findMany({
        where: {
          status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
          checkedInAt: { not: null },
          endTime: { lte: now },
        },
        orderBy: [{ endTime: "asc" }, { id: "asc" }],
        take: NOTIFICATION_BATCH_SIZE,
        select: {
          id: true,
          userId: true,
          machine: { select: { name: true, code: true } },
        },
      });

    const completionIds = completionCandidates.map(({ id }) => id);
    if (completionIds.length > 0) {
      await transaction.reservation.updateMany({
        where: {
          id: { in: completionIds },
          status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
          checkedInAt: { not: null },
        },
        data: { status: "COMPLETED" },
      });
    }

    const completions = await transaction.notification.createMany({
      data: completionCandidates.map((reservation) => ({
        userId: reservation.userId,
        reservationId: reservation.id,
        type: NotificationType.WASHING_COMPLETED,
        eventKey: `${reservation.id}:WASHING_COMPLETED`,
        title: "Yıkama tamamlandı",
        message: `${reservation.machine.name} (${reservation.machine.code}) kullanım süreniz sona erdi.`,
      })),
      skipDuplicates: true,
    });

    return {
      reminders,
      remindersCreated: reminders.length,
      completionsCreated: completions.count,
    };
  });

  await Promise.all(
    result.reminders.map(async (reminder) => {
      try {
        await sendWebPushToUser(reminder.userId, {
          title: reminder.title,
          body: reminder.message,
          url: "/my-reservations",
        });
      } catch (error) {
        console.error("Could not send reservation reminder push.", error);
      }
    }),
  );

  return {
    remindersCreated: result.remindersCreated,
    completionsCreated: result.completionsCreated,
  };
}
