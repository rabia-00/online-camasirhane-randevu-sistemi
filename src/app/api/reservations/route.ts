import { isAccessDenied, requireApprovedResident } from "@/lib/api-access";
import { getClientIp, consumeUserAndIpRateLimit } from "@/lib/rate-limit";
import { getReservationResultMessage } from "@/lib/reservation-messages";
import { reservationRequestSchema } from "@/lib/reservation-schemas";
import { createReservation } from "@/lib/reservations";

export async function POST(request: Request) {
  const access = await requireApprovedResident(request, "reservation:create");
  if (isAccessDenied(access)) return access.response;

  const parsed = reservationRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return Response.json(
      { error: "Randevu tarihi, saati veya makine seçimi geçersiz." },
      { status: 400 },
    );
  }
  const allowed = await consumeUserAndIpRateLimit({
    action: "reservation:create",
    userId: access.user.id,
    ip: getClientIp(request.headers),
    userLimit: 5,
    ipLimit: 20,
    windowMilliseconds: 15 * 60_000,
  });
  if (!allowed) {
    return Response.json(
      { error: "Çok fazla deneme yapıldı. Daha sonra tekrar deneyin." },
      { status: 429 },
    );
  }

  const result = await createReservation(access.user.id, parsed.data);
  if (!result.success) {
    const message = getReservationResultMessage(result.reason)?.error;
    return Response.json(
      { error: message ?? "Randevu oluşturulamadı." },
      { status: result.reason === "ACCOUNT_UNAUTHORIZED" ? 403 : 409 },
    );
  }
  return Response.json(
    { reservationId: result.reservationId },
    { status: 201 },
  );
}
