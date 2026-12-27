import { MachineType } from "@prisma/client";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AccountStatusNotice } from "@/components/account-status-notice";
import { ReservationBooking } from "@/app/reservations/reservation-booking";
import {
  findNextAvailableSlot,
  getAvailabilityDayBounds,
  getAvailabilityMonthBounds,
  getDailyAvailability,
  getReservationDateBounds,
  isReservationDateAllowed,
} from "@/lib/availability";
import { hasReachedMonthlyReservationQuota } from "@/lib/reservation-policy";
import { getReservationResultMessage } from "@/lib/reservation-messages";
import { reservationRequestSchema } from "@/lib/reservation-schemas";
import { prisma } from "@/lib/prisma";

function getIstanbulDate(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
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
    focus?: string;
    result?: string;
    reservation?: string;
  }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { status: true },
  });
  if (!user) {
    redirect("/login");
  }
  if (user.status !== "APPROVED") {
    return (
      <main className="mx-auto min-h-screen max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-3xl font-bold text-foreground">Randevu oluştur</h1>
        <AccountStatusNotice status={user.status} />
      </main>
    );
  }

  const params = await searchParams;
  const now = new Date();
  const { minDate, maxDate } = getReservationDateBounds(now);
  const dateResult = reservationRequestSchema.shape.date.safeParse(params.date);
  const dateIsAllowed =
    dateResult.success && isReservationDateAllowed(dateResult.data, now);
  const date = dateResult.success && dateIsAllowed ? dateResult.data : minDate;
  const dayBounds = getAvailabilityDayBounds(date);
  const [availability, activeReservations, myDayReservations] =
    await Promise.all([
      Promise.all([
        getDailyAvailability(date, MachineType.WASHER, now),
        getDailyAvailability(date, MachineType.DRYER, now),
      ]),
      prisma.reservation.findMany({
        where: {
          userId: session.user.id,
          status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
          endTime: { gt: now },
        },
        select: {
          id: true,
          machineId: true,
          startTime: true,
          machine: { select: { type: true } },
        },
      }),
      prisma.reservation.findMany({
        where: {
          userId: session.user.id,
          status: { notIn: ["CANCELLED", "CANCELLED_FAULT", "NO_SHOW"] },
          startTime: { gte: dayBounds.start, lt: dayBounds.end },
        },
        select: { machineId: true, startTime: true },
      }),
    ]);
  const machines = availability.flatMap((result) => result.machines);
  const message = getReservationResultMessage(params.result);
  const dateError =
    params.date && !dateIsAllowed
      ? dateResult.success
        ? "Randevu tarihi bugün ile en fazla 2 gün sonrası arasında olmalıdır. Bugünün uygun saatleri gösteriliyor."
        : "Seçilen tarih geçersiz. Bugünün uygun saatleri gösteriliyor."
      : undefined;

  const recommendation = await getDryerRecommendation({
    date,
    reservationId: params.reservation,
    userId: session.user.id,
    machines,
    now,
  });
  const activeUserReservations = activeReservations.map(
    ({ id, machineId, startTime, machine }) => ({
      id,
      machineId,
      startTime: startTime.toISOString(),
      date: getIstanbulDate(startTime),
      machineType: machine.type,
    }),
  );
  const focusedReservation = activeUserReservations.find(
    (reservation) => reservation.id === params.focus,
  );

  return (
    <ReservationBooking
      activeReservationTypes={[
        ...new Set(activeReservations.map(({ machine }) => machine.type)),
      ]}
      activeUserReservations={activeUserReservations}
      date={date}
      dateError={dateError}
      maxDate={maxDate}
      machines={machines}
      myReservations={myDayReservations.map(({ machineId, startTime }) => ({
        machineId,
        startTime: startTime.toISOString(),
      }))}
      focusedReservation={focusedReservation}
      minDate={minDate}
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
  now,
}: {
  date: string;
  reservationId?: string;
  userId: string;
  machines: Awaited<ReturnType<typeof getDailyAvailability>>["machines"];
  now: Date;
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
      status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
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

  const month = getAvailabilityMonthBounds(date);
  const [dryerReservations, activeDryerReservation] = await Promise.all([
    prisma.reservation.count({
      where: {
        userId,
        status: { notIn: ["CANCELLED", "CANCELLED_FAULT", "NO_SHOW"] },
        startTime: { gte: month.start, lt: month.end },
        machine: { type: MachineType.DRYER },
      },
    }),
    prisma.reservation.findFirst({
      where: {
        userId,
        status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
        endTime: { gt: now },
        machine: { type: MachineType.DRYER },
      },
      select: { id: true },
    }),
  ]);
  if (
    hasReachedMonthlyReservationQuota(dryerReservations) ||
    activeDryerReservation
  ) {
    return undefined;
  }

  const dryerMachines = machines.filter(
    (machine) => machine.type === MachineType.DRYER,
  );
  return findNextAvailableSlot(dryerMachines, reservation.endTime);
}
