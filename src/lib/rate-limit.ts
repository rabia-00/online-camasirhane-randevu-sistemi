import { createHash } from "node:crypto";

import { prisma } from "@/lib/prisma";

const STALE_ATTEMPT_RETENTION_MILLISECONDS = 24 * 60 * 60_000;

function getRateLimitKey(scope: string, identifier: string) {
  return createHash("sha256").update(`${scope}:${identifier}`).digest("hex");
}

export function getClientIp(headers: Pick<Headers, "get">) {
  const forwardedIp = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwardedIp) {
    return forwardedIp;
  }

  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || null;
}

export async function consumeRateLimit(
  scope: string,
  identifier: string,
  limit: number,
  windowMilliseconds: number,
) {
  const key = getRateLimitKey(scope, identifier);
  const staleBefore = new Date(
    Date.now() - STALE_ATTEMPT_RETENTION_MILLISECONDS,
  );
  await prisma.loginAttempt.deleteMany({
    where: { windowStartedAt: { lt: staleBefore } },
  });

  const rows = await prisma.$queryRaw<{ attempts: number }[]>`
    INSERT INTO "LoginAttempt" ("emailKey", "attempts", "windowStartedAt", "createdAt", "updatedAt")
    VALUES (${key}, 1, NOW(), NOW(), NOW())
    ON CONFLICT ("emailKey") DO UPDATE SET
      "attempts" = CASE
        WHEN "LoginAttempt"."windowStartedAt" <= NOW() - (${windowMilliseconds} * INTERVAL '1 millisecond') THEN 1
        ELSE "LoginAttempt"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "LoginAttempt"."windowStartedAt" <= NOW() - (${windowMilliseconds} * INTERVAL '1 millisecond') THEN NOW()
        ELSE "LoginAttempt"."windowStartedAt"
      END,
      "updatedAt" = NOW()
    RETURNING "attempts"
  `;

  if (!rows[0]) {
    throw new Error("Rate limit attempt could not be recorded.");
  }

  return rows[0].attempts <= limit;
}

export async function consumeUserAndIpRateLimit({
  action,
  userId,
  ip,
  userLimit,
  ipLimit,
  windowMilliseconds,
}: {
  action: string;
  userId: string;
  ip: string | null;
  userLimit: number;
  ipLimit: number;
  windowMilliseconds: number;
}) {
  const checks = [
    consumeRateLimit(`${action}:user`, userId, userLimit, windowMilliseconds),
  ];

  if (ip) {
    checks.push(
      consumeRateLimit(`${action}:ip`, ip, ipLimit, windowMilliseconds),
    );
  }

  const results = await Promise.all(checks);
  return results.every(Boolean);
}
