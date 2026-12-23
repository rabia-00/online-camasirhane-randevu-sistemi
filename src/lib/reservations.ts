import { randomInt, timingSafeEqual } from "node:crypto";

import { MachineType, Prisma } from "@prisma/client";

import {
  getAvailabilityTimeBounds,
  getAvailabilityWeekBounds,
  LAUNDRY_SCHEDULE,
} from "@/lib/availability";
import { NotificationType } from "@prisma/client";
import {
  canCancelReservation,
  canCheckInReservation,
  CHECK_IN_GRACE_PERIOD_MILLISECONDS,
  hasReachedWeeklyQuota,
  NO_SHOW_LOOKBACK_MILLISECONDS,
  NO_SHOW_PENALTY_MILLISECONDS,
} from "@/lib/reservation-policy";
import type { ReservationRequest } from "@/lib/reservation-schemas";
import { prisma } from "@/lib/prisma";

export type CancellationFailure =
  | "RESERVATION_NOT_FOUND"
  | "RESERVATION_NOT_CANCELLABLE"
  | "CANCELLATION_WINDOW_CLOSED";

export type CancellationResult =
  | { success: true }
  | { success: false; reason: CancellationFailure };

export type CheckInFailure =
  | "RESERVATION_NOT_FOUND"
  | "RESERVATION_NOT_CHECK_INABLE"
  | "CHECK_IN_WINDOW_NOT_OPEN"
  | "CHECK_IN_WINDOW_CLOSED"
  | "INVALID_CONFIRMATION_CODE"
  | "ALREADY_CHECKED_IN";

export type CheckInResult =
  | { success: true }
  | { success: false; reason: CheckInFailure };

export type ReservationFailure =
  | "USER_NOT_FOUND"
  | "PENALTY_ACTIVE"
  | "MACHINE_NOT_AVAILABLE"
  | "INVALID_SLOT"
  | "MACHINE_CONFLICT"
  | "WASHER_CONFLICT"
  | "WEEKLY_QUOTA";

export type ReservationResult =
  | { success: true; reservationId: string }
  | { success: false; reason: ReservationFailure };

const BUFFER_MILLISECONDS = LAUNDRY_SCHEDULE.bufferMinutes * 60_000;
const SLOT_MILLISECONDS = LAUNDRY_SCHEDULE.slotIntervalMinutes * 60_000;
const CHECK_IN_CODE_ATTEMPTS = 5;
const NO_SHOW_BATCH_SIZE = 500;

async function generateCheckInCode(transaction: Prisma.TransactionClient) {
  for (let attempt = 0; attempt < CHECK_IN_CODE_ATTEMPTS; attempt += 1) {
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const existing = await transaction.reservation.findUnique({
      where: { checkInCode: code },
      select: { id: true },
    });
    if (!existing) {
      return code;
    }
  }

  throw new Error("Could not generate an available reservation check-in code.");
}

function isCheckInCodeConflict(error: unknown) {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2002"
  ) {
    return false;
  }

  const target = error.meta?.target;
  return Array.isArray(target)
    ? target.includes("checkInCode")
    : typeof target === "string" && target.includes("checkInCode");
}

export async function cancelReservation(
  userId: string,
  reservationId: string,
): Promise<CancellationResult> {
  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE
    `;
    const user = await transaction.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      return { success: false, reason: "RESERVATION_NOT_FOUND" };
    }

    await transaction.$queryRaw`
      SELECT "id" FROM "Reservation"
      WHERE "id" = ${reservationId} AND "userId" = ${userId}
      FOR UPDATE
    `;
    const reservation = await transaction.reservation.findFirst({
      where: { id: reservationId, userId },
      select: { id: true, startTime: true, status: true },
    });

    if (!reservation) {
      return { success: false, reason: "RESERVATION_NOT_FOUND" };
    }

    if (reservation.status !== "CONFIRMED") {
      return { success: false, reason: "RESERVATION_NOT_CANCELLABLE" };
    }

    if (!canCancelReservation(reservation.startTime, new Date())) {
      return { success: false, reason: "CANCELLATION_WINDOW_CLOSED" };
    }

    await transaction.reservation.update({
      where: { id: reservation.id },
      data: { status: "CANCELLED" },
    });

    return { success: true };
  });
}

export async function createReservation(
  userId: string,
  request: ReservationRequest,
): Promise<ReservationResult> {
  const startTime = new Date(request.startTime);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(async (transaction) => {
        await transaction.$queryRaw`
          SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE
        `;
        const user = await transaction.user.findUnique({
          where: { id: userId },
          select: { id: true, weeklyQuota: true, penaltyUntil: true },
        });

        if (!user) {
          return { success: false, reason: "USER_NOT_FOUND" };
        }

        if (user.penaltyUntil && user.penaltyUntil > new Date()) {
          return { success: false, reason: "PENALTY_ACTIVE" };
        }

        await transaction.$queryRaw`
          SELECT "id" FROM "Machine" WHERE "id" = ${request.machineId} FOR UPDATE
        `;
        const machine = await transaction.machine.findUnique({
          where: { id: request.machineId },
          select: {
            id: true,
            type: true,
            status: true,
            durationMinutes: true,
            name: true,
            code: true,
          },
        });

        if (!machine || machine.status !== "ACTIVE") {
          return { success: false, reason: "MACHINE_NOT_AVAILABLE" };
        }

        const endTime = new Date(
          startTime.getTime() + machine.durationMinutes * 60_000,
        );
        const { start: openingTime, end: closingTime } =
          getAvailabilityTimeBounds(request.date);

        if (
          startTime <= new Date() ||
          startTime < openingTime ||
          endTime > closingTime ||
          (startTime.getTime() - openingTime.getTime()) % SLOT_MILLISECONDS !==
            0
        ) {
          return { success: false, reason: "INVALID_SLOT" };
        }

        const machineConflict = await transaction.reservation.findFirst({
          where: {
            machineId: machine.id,
            status: { notIn: ["CANCELLED", "NO_SHOW"] },
            startTime: {
              lt: new Date(endTime.getTime() + BUFFER_MILLISECONDS),
            },
            endTime: {
              gt: new Date(startTime.getTime() - BUFFER_MILLISECONDS),
            },
          },
          select: { id: true },
        });

        if (machineConflict) {
          return { success: false, reason: "MACHINE_CONFLICT" };
        }

        if (machine.type === "WASHER") {
          const anotherWasherReservation =
            await transaction.reservation.findFirst({
              where: {
                userId,
                machineId: { not: machine.id },
                status: { notIn: ["CANCELLED", "NO_SHOW"] },
                startTime: { lt: endTime },
                endTime: { gt: startTime },
                machine: { type: MachineType.WASHER },
              },
              select: { id: true },
            });

          if (anotherWasherReservation) {
            return { success: false, reason: "WASHER_CONFLICT" };
          }
        }

        const week = getAvailabilityWeekBounds(request.date);
        const weeklyReservations = await transaction.reservation.count({
          where: {
            userId,
            status: { notIn: ["CANCELLED", "NO_SHOW"] },
            startTime: { gte: week.start, lt: week.end },
            machine: { type: machine.type },
          },
        });

        if (hasReachedWeeklyQuota(weeklyReservations, user.weeklyQuota)) {
          return { success: false, reason: "WEEKLY_QUOTA" };
        }

        const reservation = await transaction.reservation.create({
          data: {
            userId,
            machineId: machine.id,
            startTime,
            endTime,
            checkInCode: await generateCheckInCode(transaction),
          },
          select: { id: true },
        });
        const startLabel = new Intl.DateTimeFormat("tr-TR", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: LAUNDRY_SCHEDULE.timeZone,
        }).format(startTime);
        await transaction.notification.create({
          data: {
            userId,
            reservationId: reservation.id,
            type: NotificationType.RESERVATION_CONFIRMED,
            eventKey: `${reservation.id}:RESERVATION_CONFIRMED`,
            title: "Randevunuz onaylandı",
            message: `${machine.name} (${machine.code}) için ${startLabel} randevunuz oluşturuldu.`,
          },
        });

        return { success: true, reservationId: reservation.id };
      });
    } catch (error) {
      if (!isCheckInCodeConflict(error) || attempt === 2) {
        throw error;
      }
    }
  }

  throw new Error("Could not create a reservation after retrying its code.");
}

export async function checkInReservation(
  userId: string,
  reservationId: string,
  confirmationCode: string,
  now = new Date(),
): Promise<CheckInResult> {
  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`
      SELECT "id" FROM "Reservation"
      WHERE "id" = ${reservationId} AND "userId" = ${userId}
      FOR UPDATE
    `;
    const reservation = await transaction.reservation.findFirst({
      where: { id: reservationId, userId },
      select: {
        id: true,
        startTime: true,
        status: true,
        checkInCode: true,
        checkedInAt: true,
      },
    });

    if (!reservation) {
      return { success: false, reason: "RESERVATION_NOT_FOUND" };
    }
    if (reservation.status !== "CONFIRMED") {
      return { success: false, reason: "RESERVATION_NOT_CHECK_INABLE" };
    }
    if (reservation.checkedInAt) {
      return { success: false, reason: "ALREADY_CHECKED_IN" };
    }
    if (now.getTime() < reservation.startTime.getTime()) {
      return { success: false, reason: "CHECK_IN_WINDOW_NOT_OPEN" };
    }
    if (!canCheckInReservation(reservation.startTime, now)) {
      return { success: false, reason: "CHECK_IN_WINDOW_CLOSED" };
    }

    const storedCode = Buffer.from(reservation.checkInCode, "utf8");
    const submittedCode = Buffer.from(confirmationCode, "utf8");
    if (
      storedCode.length !== submittedCode.length ||
      !timingSafeEqual(storedCode, submittedCode)
    ) {
      return { success: false, reason: "INVALID_CONFIRMATION_CODE" };
    }

    await transaction.reservation.update({
      where: { id: reservation.id },
      data: { checkedInAt: now },
    });
    return { success: true };
  });
}

export async function processNoShowReservations(now = new Date()) {
  return prisma.$transaction(async (transaction) => {
    const overdueUsers = await transaction.$queryRaw<{ userId: string }[]>`
      SELECT DISTINCT "userId"
      FROM "Reservation"
      WHERE "status" = 'CONFIRMED'::"ReservationStatus"
        AND "checkedInAt" IS NULL
        AND "startTime" < ${new Date(now.getTime() - CHECK_IN_GRACE_PERIOD_MILLISECONDS)}
      ORDER BY "userId"
      LIMIT ${NO_SHOW_BATCH_SIZE}
    `;

    if (overdueUsers.length === 0) {
      return { processedCount: 0, penalizedUserCount: 0 };
    }

    const userIds = overdueUsers.map(({ userId }) => userId);
    await transaction.$queryRaw`
      SELECT "id" FROM "User"
      WHERE "id" IN (${Prisma.join(userIds)})
      ORDER BY "id"
      FOR UPDATE
    `;

    const overdueReservations = await transaction.$queryRaw<
      { id: string; userId: string }[]
    >`
      SELECT "id", "userId"
      FROM "Reservation"
      WHERE "userId" IN (${Prisma.join(userIds)})
        AND "status" = 'CONFIRMED'::"ReservationStatus"
        AND "checkedInAt" IS NULL
        AND "startTime" < ${new Date(now.getTime() - CHECK_IN_GRACE_PERIOD_MILLISECONDS)}
      ORDER BY "userId", "startTime", "id"
      LIMIT ${NO_SHOW_BATCH_SIZE}
      FOR UPDATE SKIP LOCKED
    `;

    if (overdueReservations.length === 0) {
      return { processedCount: 0, penalizedUserCount: 0 };
    }

    const reservationIds = overdueReservations.map(({ id }) => id);

    const updatedReservations = await transaction.reservation.updateMany({
      where: {
        id: { in: reservationIds },
        status: "CONFIRMED",
        checkedInAt: null,
      },
      data: { status: "NO_SHOW" },
    });

    const penaltyCandidates = await transaction.$queryRaw<{ userId: string }[]>`
      SELECT "userId"
      FROM "Reservation"
      WHERE "userId" IN (${Prisma.join(userIds)})
        AND "status" = 'NO_SHOW'::"ReservationStatus"
        AND "startTime" >= ${new Date(now.getTime() - NO_SHOW_LOOKBACK_MILLISECONDS)}
        AND "startTime" <= ${now}
      GROUP BY "userId"
      HAVING COUNT(*) >= 2
    `;

    if (penaltyCandidates.length > 0) {
      const penalizedUserIds = penaltyCandidates.map(({ userId }) => userId);
      const penaltyUntil = new Date(
        now.getTime() + NO_SHOW_PENALTY_MILLISECONDS,
      );
      const users = await transaction.user.findMany({
        where: { id: { in: penalizedUserIds } },
        select: { id: true, penaltyUntil: true },
      });
      const usersToPenalize = users
        .filter(
          (user) =>
            !user.penaltyUntil ||
            user.penaltyUntil.getTime() < penaltyUntil.getTime(),
        )
        .map(({ id }) => id);
      if (usersToPenalize.length > 0) {
        await transaction.user.updateMany({
          where: { id: { in: usersToPenalize } },
          data: { penaltyUntil },
        });
      }
    }

    return {
      processedCount: updatedReservations.count,
      penalizedUserCount: penaltyCandidates.length,
    };
  });
}
