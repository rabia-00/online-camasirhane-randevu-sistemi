import { MachineType } from "@prisma/client";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { ReservationBooking } from "@/app/reservations/reservation-booking";
import {
  findNextAvailableSlot,
  getAvailabilityDayBounds,
  getAvailabilityWeekBounds,
  getDailyAvailability,
  LAUNDRY_SCHEDULE,
} from "@/lib/availability";
import { getReservationResultMessage } from "@/lib/reservation-messages";
import { reservationRequestSchema } from "@/lib/reservation-schemas";
import { prisma } from "@/lib/prisma";

function todayInIstanbul() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: LAUNDRY_SCHEDULE.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string;
    result?: string;
    reservation?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const params = await searchParams;
  const dateResult = reservationRequestSchema.shape.date.safeParse(params.date);
  const date = dateResult.success ? dateResult.data : todayInIstanbul();
  const now = new Date();
  const availability = await Promise.all([
    getDailyAvailability(date, MachineType.WASHER, now),
    getDailyAvailability(date, MachineType.DRYER, now),
  ]);
  const machines = availability.flatMap((result) => result.machines);
  const message = getReservationResultMessage(params.result);
  const dateError =
    params.date && !dateResult.success
      ? "Seçilen tarih geçersiz. Bugünün uygun saatleri gösteriliyor."
      : undefined;

  const recommendation = await getDryerRecommendation({
    date,
    reservationId: params.reservation,
    userId: session.user.id,
    machines,
  });

  return (
    <ReservationBooking
      date={date}
      dateError={dateError}
      machines={machines}
      recommendation={recommendation}
      resultMessage={message}
    />
  );
}

async function getDryerRecommendation({
  date,
  reservationId,
  userId,
  machines,
}: {
  date: string;
  reservationId?: string;
  userId: string;
  machines: Awaited<ReturnType<typeof getDailyAvailability>>["machines"];
}) {
  if (
    typeof reservationId !== "string" ||
    reservationId.length === 0 ||
    reservationId.length > 64
  ) {
    return undefined;
  }

  const day = getAvailabilityDayBounds(date);
  const reservation = await prisma.reservation.findFirst({
    where: {
      id: reservationId,
      userId,
      status: "CONFIRMED",
      startTime: {
        gte: day.start,
        lt: day.end,
      },
      machine: { type: MachineType.WASHER },
    },
    select: { endTime: true },
  });
  if (!reservation) {
    return undefined;
  }

  const week = getAvailabilityWeekBounds(date);
  const [user, dryerReservations] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { weeklyQuota: true },
    }),
    prisma.reservation.count({
      where: {
        userId,
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
        startTime: { gte: week.start, lt: week.end },
        machine: { type: MachineType.DRYER },
      },
    }),
  ]);
  if (!user || dryerReservations >= user.weeklyQuota) {
    return undefined;
  }

  const dryerMachines = machines.filter(
    (machine) => machine.type === MachineType.DRYER,
  );
  return findNextAvailableSlot(dryerMachines, reservation.endTime);
}
