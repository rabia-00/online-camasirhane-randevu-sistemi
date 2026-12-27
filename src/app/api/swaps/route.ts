import { z } from "zod";

import { isAccessDenied, requireApprovedResident } from "@/lib/api-access";
import { prisma } from "@/lib/prisma";
import { createSwapRequest } from "@/lib/reservation-features";

const swapSchema = z.object({
  reservationId: z.string().min(1).max(64),
  targetReservationId: z.string().min(1).max(64),
});

export async function GET(request: Request) {
  const access = await requireApprovedResident(request, "swap:list-incoming");
  if (isAccessDenied(access)) return access.response;

  const swaps = await prisma.swapRequest.findMany({
    where: {
      status: "PENDING",
      expiresAt: { gt: new Date() },
      targetReservation: { userId: access.user.id },
    },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      expiresAt: true,
      reservation: {
        select: {
          startTime: true,
          machine: { select: { name: true, code: true } },
        },
      },
    },
  });
  return Response.json({ swaps });
}

export async function POST(request: Request) {
  const access = await requireApprovedResident(request, "swap:create");
  if (isAccessDenied(access)) return access.response;

  const parsed = swapSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "Takas randevusu seçimi geçersiz." },
      { status: 400 },
    );
  }
  const result = await createSwapRequest(
    access.user.id,
    parsed.data.reservationId,
    parsed.data.targetReservationId,
  );
  if (!result.success) {
    const message =
      result.reason === "FORBIDDEN"
        ? "Takasın iki tarafı da etkin ve onaylı yurt sakini olmalıdır."
        : result.reason === "SWAP_PENDING"
          ? "Bu randevular için zaten geçerli bir takas isteği var."
          : "Aynı gün ve takas koşullarına uyan randevu bulunamadı.";
    return Response.json(
      { error: message },
      { status: result.reason === "FORBIDDEN" ? 403 : 409 },
    );
  }
  return Response.json(result, { status: 201 });
}
