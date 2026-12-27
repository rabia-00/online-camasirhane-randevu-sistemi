import { z } from "zod";

import { isAccessDenied, requireApprovedResident } from "@/lib/api-access";
import { reportReservationFault } from "@/lib/reservation-features";

const faultSchema = z.object({
  reason: z.enum([
    "Su almıyor",
    "Kilitlenmiyor",
    "Kazan dönmüyor",
    "Hata kodu / Diğer",
  ]),
  note: z.string().trim().max(200).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireApprovedResident(
    request,
    "reservation:fault-report",
  );
  if (isAccessDenied(access)) return access.response;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = faultSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Arıza nedeni veya notu geçersiz." },
      { status: 400 },
    );
  }

  const result = await reportReservationFault(
    access.user.id,
    id,
    parsed.data.reason,
    parsed.data.note || null,
  );
  if (!result.success) {
    const messages = {
      FORBIDDEN: "Bu işlem için etkin ve onaylı yurt sakini hesabı gerekir.",
      RESERVATION_NOT_ACTIVE:
        "Arıza yalnızca aktif randevu için bildirilebilir.",
      FAULT_WINDOW_CLOSED:
        "Arıza bildirimi randevuya yakın veya kullanım sırasında yapılabilir.",
      FAULT_ALREADY_REPORTED:
        "Bu randevu veya makine için yakın zamanda arıza bildirildi.",
    } as const;
    const status = result.reason === "FORBIDDEN" ? 403 : 409;
    return Response.json({ error: messages[result.reason] }, { status });
  }
  return Response.json(result);
}
