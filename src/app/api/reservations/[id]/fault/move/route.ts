import { z } from "zod";

import { isAccessDenied, requireApprovedResident } from "@/lib/api-access";
import { moveFaultReservation } from "@/lib/reservation-features";

const moveSchema = z.object({ machineId: z.string().min(1).max(64) });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireApprovedResident(
    request,
    "reservation:fault-move",
  );
  if (isAccessDenied(access)) return access.response;

  const { id } = await context.params;
  const parsed = moveSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: "Yedek makine seçimi geçersiz." },
      { status: 400 },
    );
  }
  const result = await moveFaultReservation(
    access.user.id,
    id,
    parsed.data.machineId,
  );
  if (!result.success) {
    const message =
      result.reason === "FORBIDDEN"
        ? "Bu işlem için etkin ve onaylı yurt sakini hesabı gerekir."
        : result.reason === "MACHINE_NOT_AVAILABLE"
          ? "Seçilen yedek makine artık boş değil."
          : "Bu arıza bildirimi artık taşınamaz.";
    return Response.json(
      { error: message },
      { status: result.reason === "FORBIDDEN" ? 403 : 409 },
    );
  }
  return Response.json(result);
}
