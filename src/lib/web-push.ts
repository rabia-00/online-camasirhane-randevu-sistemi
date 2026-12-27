import {
  sendNotification,
  setVapidDetails,
  WebPushError,
} from "web-push";

import { prisma } from "@/lib/prisma";

export function getWebPushConfiguration() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim();

  if (!publicKey || !privateKey || !subject) {
    return null;
  }

  return { publicKey, privateKey, subject };
}

export async function sendWebPushToUser(
  userId: string,
  notification: { title: string; body: string; url: string },
) {
  const subscriptions = await prisma.pushSubscription.findMany({
    where: { userId },
    select: { endpoint: true, p256dh: true, auth: true },
  });
  if (subscriptions.length === 0) return;

  const configuration = getWebPushConfiguration();
  if (!configuration) {
    throw new Error("Web Push VAPID configuration is incomplete.");
  }

  setVapidDetails(
    configuration.subject,
    configuration.publicKey,
    configuration.privateKey,
  );

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth,
            },
          },
          JSON.stringify(notification),
          { TTL: 60 * 60 },
        );
      } catch (error) {
        if (
          error instanceof WebPushError &&
          (error.statusCode === 404 || error.statusCode === 410)
        ) {
          await prisma.pushSubscription.deleteMany({
            where: { endpoint: subscription.endpoint },
          });
          return;
        }

        console.error("Web Push delivery failed.", {
          statusCode: error instanceof WebPushError ? error.statusCode : null,
        });
      }
    }),
  );
}
