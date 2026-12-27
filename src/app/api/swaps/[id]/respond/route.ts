import { z } from "zod";

import { isAccessDenied, requireApprovedResident } from "@/lib/api-access";
import { respondToSwapRequest } from "@/lib/reservation-features";

const responseSchema = z.object({ decision: z.enum(["ACCEPTED", "REJECTED"]) });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const access = await requireApprovedResident(request, "swap:respond");
  if (isAccessDenied(access)) return access.response;

  const { id } = await context.params;
  const parsed = responseSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return Response.json({ error: "Takas yanıtı geçersiz." }, { status: 400 });
  }
  const result = await respondToSwapRequest(
    access.user.id,
    id,
    parsed.data.decision,
  );
  if (!result.success) {
    const message =
      result.reason === "FORBIDDEN"
        ? "Takasın iki tarafı da etkin ve onaylı yurt sakini olmalıdır."
        : result.reason === "SWAP_EXPIRED"
          ? "Takas isteğinin süresi doldu."
          : "Takas isteği artık geçerli değil.";
    return Response.json(
      { error: message },
      { status: result.reason === "FORBIDDEN" ? 403 : 409 },
    );
  }
  return Response.json(result);
}
