import { z } from "zod";

function isAllowedPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const allowedHost =
      hostname === "fcm.googleapis.com" ||
      hostname.endsWith(".push.services.mozilla.com") ||
      hostname.endsWith(".push.apple.com") ||
      hostname.endsWith(".notify.windows.com");

    return (
      url.protocol === "https:" &&
      url.port === "" &&
      !url.username &&
      !url.password &&
      allowedHost
    );
  } catch {
    return false;
  }
}

export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .url()
    .max(2048)
    .refine(isAllowedPushEndpoint, "Push aboneliği adresi geçersiz."),
  keys: z.object({
    p256dh: z.string().min(1).max(256),
    auth: z.string().min(1).max(256),
  }),
});

export const pushEndpointSchema = z
  .string()
  .url()
  .max(2048)
  .refine(isAllowedPushEndpoint, "Push aboneliği adresi geçersiz.");
