import { MachineType } from "@prisma/client";

import {
  getAvailabilityTimeBounds,
  getAvailabilityWeekBounds,
  LAUNDRY_SCHEDULE,
} from "@/lib/availability";
import { canCancelReservation } from "@/lib/reservation-policy";
import type { ReservationRequest } from "@/lib/reservation-schemas";
import { prisma } from "@/lib/prisma";

export type CancellationFailure =
  | "RESERVATION_NOT_FOUND"
  | "RESERVATION_NOT_CANCELLABLE"
  | "CANCELLATION_WINDOW_CLOSED";

export type CancellationResult =
  | { success: true }
  | { success: false; reason: CancellationFailure };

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

  return prisma.$transaction(async (transaction) => {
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
      },
    });

    if (!machine || machine.status !== "ACTIVE") {
      return { success: false, reason: "MACHINE_NOT_AVAILABLE" };
    }

    const endTime = new Date(
      startTime.getTime() + machine.durationMinutes * 60_000,
    );
    const { start: openingTime, end: closingTime } = getAvailabilityTimeBounds(
      request.date,
    );

    if (
      startTime <= new Date() ||
      startTime < openingTime ||
      endTime > closingTime ||
      (startTime.getTime() - openingTime.getTime()) % SLOT_MILLISECONDS !== 0
    ) {
      return { success: false, reason: "INVALID_SLOT" };
    }

    const machineConflict = await transaction.reservation.findFirst({
      where: {
        machineId: machine.id,
        status: { not: "CANCELLED" },
        startTime: { lt: new Date(endTime.getTime() + BUFFER_MILLISECONDS) },
        endTime: { gt: new Date(startTime.getTime() - BUFFER_MILLISECONDS) },
      },
      select: { id: true },
    });

    if (machineConflict) {
      return { success: false, reason: "MACHINE_CONFLICT" };
    }

    if (machine.type === "WASHER") {
      const anotherWasherReservation = await transaction.reservation.findFirst({
        where: {
          userId,
          machineId: { not: machine.id },
          status: { not: "CANCELLED" },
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
        status: { not: "CANCELLED" },
        startTime: { gte: week.start, lt: week.end },
        machine: { type: machine.type },
      },
    });

    if (weeklyReservations >= user.weeklyQuota) {
      return { success: false, reason: "WEEKLY_QUOTA" };
    }

    const reservation = await transaction.reservation.create({
      data: {
        userId,
        machineId: machine.id,
        startTime,
        endTime,
      },
      select: { id: true },
    });

    return { success: true, reservationId: reservation.id };
  });
}
