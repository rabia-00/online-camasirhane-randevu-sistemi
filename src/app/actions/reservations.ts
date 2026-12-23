"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { invalidateAdminDashboardData } from "@/lib/admin-analytics";
import { consumeUserAndIpRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  checkInRequestSchema,
  reservationRequestSchema,
} from "@/lib/reservation-schemas";
import {
  cancelReservation,
  checkInReservation,
  createReservation,
} from "@/lib/reservations";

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

  const allowed = await consumeUserAndIpRateLimit({
    action: "reservation:create",
    userId: session.user.id,
    ip: getClientIp(await headers()),
    userLimit: 5,
    ipLimit: 20,
    windowMilliseconds: 15 * 60_000,
  });
  if (!allowed) {
    redirectWithResult(date, "rate-limited");
  }

  const result = await createReservation(session.user.id, parsed.data);

  if (!result.success) {
    redirectWithResult(date, result.reason);
  }

  revalidatePath("/reservations");
  revalidatePath("/my-reservations");
  revalidatePath("/dashboard");
  invalidateAdminDashboardData();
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

  const allowed = await consumeUserAndIpRateLimit({
    action: "reservation:cancel",
    userId: session.user.id,
    ip: getClientIp(await headers()),
    userLimit: 10,
    ipLimit: 30,
    windowMilliseconds: 15 * 60_000,
  });
  if (!allowed) {
    redirect("/my-reservations?result=rate-limited");
  }

  const result = await cancelReservation(session.user.id, reservationId);
  if (!result.success) {
    redirect(`/my-reservations?result=${result.reason}`);
  }

  revalidatePath("/reservations");
  revalidatePath("/my-reservations");
  invalidateAdminDashboardData();
  redirect("/my-reservations?result=cancelled");
}

export async function checkInReservationAction(formData: FormData) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const parsed = checkInRequestSchema.safeParse({
    reservationId: formData.get("reservationId"),
    confirmationCode: formData.get("confirmationCode"),
  });
  if (!parsed.success) {
    redirect("/my-reservations?result=invalid-check-in");
  }

  const allowed = await consumeUserAndIpRateLimit({
    action: "reservation:check-in",
    userId: session.user.id,
    ip: getClientIp(await headers()),
    userLimit: 10,
    ipLimit: 30,
    windowMilliseconds: 15 * 60_000,
  });
  if (!allowed) {
    redirect("/my-reservations?result=rate-limited");
  }

  const result = await checkInReservation(
    session.user.id,
    parsed.data.reservationId,
    parsed.data.confirmationCode,
  );
  if (!result.success) {
    redirect(`/my-reservations?result=${result.reason}`);
  }

  revalidatePath("/my-reservations");
  revalidatePath("/reservations");
  invalidateAdminDashboardData();
  redirect("/my-reservations?result=checked-in");
}
