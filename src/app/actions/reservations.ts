"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { reservationRequestSchema } from "@/lib/reservation-schemas";
import { cancelReservation, createReservation } from "@/lib/reservations";

function redirectWithResult(
  date: string,
  result: string,
  reservationId?: string,
): never {
  const params = new URLSearchParams({ date, result });
  if (reservationId) {
    params.set("reservation", reservationId);
  }
  redirect(`/reservations?${params.toString()}`);
}

export async function createReservationAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const rawDate = formData.get("date");
  const date = typeof rawDate === "string" ? rawDate : "";
  const parsed = reservationRequestSchema.safeParse({
    machineId: formData.get("machineId"),
    date: rawDate,
    startTime: formData.get("startTime"),
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const invalidField =
      firstIssue?.path[0] === "machineId"
        ? "machine"
        : firstIssue?.path[0] === "date"
          ? "date"
          : "time";
    redirectWithResult(date, `invalid-${invalidField}`);
  }

  const result = await createReservation(session.user.id, parsed.data);

  if (!result.success) {
    redirectWithResult(date, result.reason);
  }

  revalidatePath("/reservations");
  revalidatePath("/my-reservations");
  revalidatePath("/dashboard");
  redirectWithResult(date, "created", result.reservationId);
}

export async function cancelReservationAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const reservationId = formData.get("reservationId");
  if (
    typeof reservationId !== "string" ||
    reservationId.length === 0 ||
    reservationId.length > 64
  ) {
    redirect("/my-reservations?result=invalid-reservation");
  }

  const result = await cancelReservation(session.user.id, reservationId);
  if (!result.success) {
    redirect(`/my-reservations?result=${result.reason}`);
  }

  revalidatePath("/reservations");
  revalidatePath("/my-reservations");
  redirect("/my-reservations?result=cancelled");
}
