import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const verifySchema = z.object({
  verificationCode: z.string().regex(/^KYK-CH-(?:[A-F0-9]{6}|[A-F0-9]{12})$/),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json(
      { error: "Giriş yapmanız gerekiyor." },
      { status: 401 },
    );
  }
  const staff = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, role: true, isActive: true },
  });
  if (!staff?.isActive || staff.role !== "ADMIN") {
    const forwardedFor = request.headers.get("x-forwarded-for");
    await prisma.auditLog.create({
      data: {
        userId: staff?.id,
        email: staff?.email ?? session.user.email,
        action: "reservation:verify-code",
        result: "FORBIDDEN",
        ipAddress: forwardedFor?.split(",")[0]?.trim() ?? null,
      },
    });
    return Response.json(
      { error: "Bu işlem yalnızca görevli tarafından yapılabilir." },
      { status: 403 },
    );
  }

  const parsed = verifySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "Doğrulama kodu biçimi geçersiz." },
      { status: 400 },
    );
  }
  const reservation = await prisma.reservation.findUnique({
    where: { verificationCode: parsed.data.verificationCode },
    select: {
      id: true,
      startTime: true,
      endTime: true,
      status: true,
      machine: { select: { name: true, code: true } },
    },
  });
  const now = new Date();
  const valid =
    !!reservation &&
    ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(reservation.status) &&
    now <= new Date(reservation.endTime.getTime() + 10 * 60_000);
  const forwardedFor = request.headers.get("x-forwarded-for");
  await prisma.auditLog.create({
    data: {
      userId: staff.id,
      email: staff.email,
      action: "reservation:verify-code",
      result: valid ? "VERIFIED" : "INVALID",
      ipAddress: forwardedFor?.split(",")[0]?.trim() ?? null,
    },
  });
  return Response.json({
    valid,
    ...(valid && reservation
      ? {
          machine: reservation.machine,
          startTime: reservation.startTime,
          endTime: reservation.endTime,
        }
      : {}),
  });
}
