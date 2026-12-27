import { isAccessDenied, requireApprovedResident } from "@/lib/api-access";
import { getSwapCandidates } from "@/lib/reservation-features";

export async function GET(request: Request) {
  const access = await requireApprovedResident(request, "swap:list-candidates");
  if (isAccessDenied(access)) return access.response;

  const reservationId = new URL(request.url).searchParams.get("reservationId");
  if (!reservationId || reservationId.length > 64) {
    return Response.json(
      { error: "Randevu seçimi geçersiz." },
      { status: 400 },
    );
  }
  const result = await getSwapCandidates(access.user.id, reservationId);
  if (!result.success) {
    return Response.json(
      { error: "Bu randevu için takas yapılamıyor." },
      { status: 409 },
    );
  }
  return Response.json(result);
}
