import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { processNoShowReservations } from "@/lib/reservations";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "No-show job authentication is not configured." },
      { status: 503 },
    );
  }

  const authorization = request.headers.get("authorization") ?? "";
  const expectedAuthorization = `Bearer ${secret}`;
  const authorizationBuffer = Buffer.from(authorization);
  const expectedBuffer = Buffer.from(expectedAuthorization);
  if (
    authorizationBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(authorizationBuffer, expectedBuffer)
  ) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await processNoShowReservations();
  return NextResponse.json(result);
}
