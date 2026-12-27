import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";

import { MACHINE_CYCLE } from "@/lib/machine-cycle";
import { prisma } from "@/lib/prisma";
import { canSwapPair, getSwapRequestExpiry } from "@/lib/swap-policy";

const SWAP_NOTICE_MS = 30 * 60_000;
const ACTIVE_STATUSES = ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] as const;

async function recordDeniedAccess(
  transaction: Prisma.TransactionClient,
  userId: string,
  action: string,
) {
  const user = await transaction.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true },
  });
  await transaction.auditLog.create({
    data: {
      userId: user?.id,
      email: user?.email,
      action,
      result: "FORBIDDEN",
    },
  });
}

async function newVerificationCode(
  transaction: Prisma.TransactionClient,
  reserved: ReadonlySet<string> = new Set(),
) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = `KYK-CH-${randomBytes(6).toString("hex").toUpperCase()}`;
    if (reserved.has(code)) continue;
    const used = await transaction.reservation.findUnique({
      where: { verificationCode: code },
      select: { id: true },
    });
    if (!used) return code;
  }
  throw new Error("Benzersiz randevu doğrulama kodu üretilemedi.");
}

async function residentIsActive(
  transaction: Prisma.TransactionClient,
  userId: string,
) {
  const user = await transaction.user.findUnique({
    where: { id: userId },
    select: {
      isActive: true,
      role: true,
      status: true,
      blockNumber: true,
      apartmentNumber: true,
    },
  });
  return Boolean(
    user &&
      user.isActive &&
      user.role === "RESIDENT" &&
      user.status === "APPROVED" &&
      user.blockNumber.trim() &&
      user.apartmentNumber.trim(),
  );
}

async function hasMachineConflict(
  transaction: Prisma.TransactionClient,
  machineId: string,
  startTime: Date,
  exceptReservationId: string,
) {
  const machineBlockedUntil = new Date(
    startTime.getTime() +
      (MACHINE_CYCLE.washMinutes + MACHINE_CYCLE.unloadMinutes) * 60_000,
  );
  return transaction.reservation.findFirst({
    where: {
      id: { not: exceptReservationId },
      machineId,
      status: { in: [...ACTIVE_STATUSES] },
      startTime: { lt: machineBlockedUntil },
      endTime: {
        gt: new Date(
          startTime.getTime() - MACHINE_CYCLE.unloadMinutes * 60_000,
        ),
      },
    },
    select: { id: true },
  });
}

export async function reportReservationFault(
  userId: string,
  reservationId: string,
  reason: string,
  note: string | null,
  now = new Date(),
) {
  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    const user = await transaction.user.findUnique({
      where: { id: userId },
      select: {
        status: true,
        role: true,
        isActive: true,
        blockNumber: true,
        apartmentNumber: true,
      },
    });
    if (
      !user ||
      !user.isActive ||
      user.role !== "RESIDENT" ||
      user.status !== "APPROVED" ||
      !user.blockNumber.trim() ||
      !user.apartmentNumber.trim()
    ) {
      await recordDeniedAccess(transaction, userId, "reservation:fault-report");
      return { success: false as const, reason: "FORBIDDEN" as const };
    }

    const snapshot = await transaction.reservation.findFirst({
      where: { id: reservationId, userId },
      select: {
        id: true,
        machineId: true,
        startTime: true,
        endTime: true,
        status: true,
        machine: { select: { type: true } },
      },
    });
    if (!snapshot) {
      return {
        success: false as const,
        reason: "RESERVATION_NOT_ACTIVE" as const,
      };
    }
    await transaction.$queryRaw`SELECT "id" FROM "Machine" WHERE "id" = ${snapshot.machineId} FOR UPDATE`;
    await transaction.$queryRaw`SELECT "id" FROM "Reservation" WHERE "id" = ${reservationId} FOR UPDATE`;
    const reservation = await transaction.reservation.findFirst({
      where: { id: reservationId, userId },
      select: {
        id: true,
        machineId: true,
        startTime: true,
        endTime: true,
        status: true,
        machine: { select: { type: true } },
      },
    });
    if (
      !reservation ||
      !ACTIVE_STATUSES.includes(
        reservation.status as (typeof ACTIVE_STATUSES)[number],
      )
    ) {
      return {
        success: false as const,
        reason: "RESERVATION_NOT_ACTIVE" as const,
      };
    }
    if (reservation.machineId !== snapshot.machineId) {
      return {
        success: false as const,
        reason: "RESERVATION_NOT_ACTIVE" as const,
      };
    }
    if (
      now.getTime() < reservation.startTime.getTime() - SWAP_NOTICE_MS ||
      now.getTime() >
        reservation.endTime.getTime() + MACHINE_CYCLE.unloadMinutes * 60_000
    ) {
      return {
        success: false as const,
        reason: "FAULT_WINDOW_CLOSED" as const,
      };
    }

    const previousFault = await transaction.machineFaultReport.findFirst({
      where: {
        machineId: reservation.machineId,
        createdAt: { gte: new Date(now.getTime() - 15 * 60_000) },
      },
      select: { id: true },
    });
    const existingReport = await transaction.machineFaultReport.findUnique({
      where: { reservationId },
      select: { id: true },
    });
    const machine = await transaction.machine.findUnique({
      where: { id: reservation.machineId },
      select: { status: true },
    });
    if (previousFault || existingReport || machine?.status !== "ACTIVE") {
      return {
        success: false as const,
        reason: "FAULT_ALREADY_REPORTED" as const,
      };
    }

    await transaction.machine.update({
      where: { id: reservation.machineId },
      data: { status: "OUT_OF_SERVICE" },
    });
    const report = await transaction.machineFaultReport.create({
      data: {
        reservationId,
        machineId: reservation.machineId,
        reportedById: userId,
        reason,
        note,
      },
      select: { id: true },
    });

    const candidate = await transaction.machine.findFirst({
      where: {
        id: { not: reservation.machineId },
        type: reservation.machine.type,
        status: "ACTIVE",
        reservations: {
          none: {
            status: { in: [...ACTIVE_STATUSES] },
            startTime: {
              lt: new Date(
                reservation.startTime.getTime() +
                  (MACHINE_CYCLE.washMinutes + MACHINE_CYCLE.unloadMinutes) *
                    60_000,
              ),
            },
            endTime: {
              gt: new Date(
                reservation.startTime.getTime() -
                  MACHINE_CYCLE.unloadMinutes * 60_000,
              ),
            },
          },
        },
      },
      orderBy: { code: "asc" },
      select: { id: true, name: true, code: true },
    });

    if (!candidate) {
      await transaction.reservation.update({
        where: { id: reservation.id },
        data: {
          status: "CANCELLED_FAULT",
          verificationCode: await newVerificationCode(transaction),
          maintenanceNotice:
            "Makine arızası nedeniyle randevu iptal edildi; aylık hakkınız iade edildi.",
        },
      });
      return { success: true as const, reportId: report.id, candidate: null };
    }

    return { success: true as const, reportId: report.id, candidate };
  });
}

export async function moveFaultReservation(
  userId: string,
  reservationId: string,
  machineId: string,
  now = new Date(),
) {
  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    if (!(await residentIsActive(transaction, userId))) {
      await recordDeniedAccess(transaction, userId, "reservation:fault-move");
      return { success: false as const, reason: "FORBIDDEN" as const };
    }
    const snapshot = await transaction.reservation.findFirst({
      where: { id: reservationId, userId },
      include: { faultReport: true, machine: { select: { type: true } } },
    });
    if (!snapshot) {
      return { success: false as const, reason: "FAULT_NOT_PENDING" as const };
    }
    const machineLocks = [...new Set([snapshot.machineId, machineId])].sort();
    await transaction.$queryRaw`SELECT "id" FROM "Machine" WHERE "id" IN (${Prisma.join(machineLocks)}) ORDER BY "id" FOR UPDATE`;
    await transaction.$queryRaw`SELECT "id" FROM "Reservation" WHERE "id" = ${reservationId} FOR UPDATE`;
    const reservation = await transaction.reservation.findFirst({
      where: { id: reservationId, userId },
      include: { faultReport: true, machine: { select: { type: true } } },
    });
    if (
      !reservation ||
      !reservation.faultReport ||
      reservation.faultReport.status !== "PENDING" ||
      !ACTIVE_STATUSES.includes(
        reservation.status as (typeof ACTIVE_STATUSES)[number],
      )
    ) {
      return { success: false as const, reason: "FAULT_NOT_PENDING" as const };
    }
    if (
      reservation.machineId !== snapshot.machineId ||
      now.getTime() >
        reservation.endTime.getTime() + MACHINE_CYCLE.unloadMinutes * 60_000
    ) {
      return { success: false as const, reason: "FAULT_NOT_PENDING" as const };
    }
    const replacement = await transaction.machine.findUnique({
      where: { id: machineId },
      select: { id: true, name: true, code: true, type: true, status: true },
    });
    if (
      !replacement ||
      replacement.status !== "ACTIVE" ||
      replacement.type !== reservation.machine.type
    ) {
      return {
        success: false as const,
        reason: "MACHINE_NOT_AVAILABLE" as const,
      };
    }
    if (
      await hasMachineConflict(
        transaction,
        machineId,
        reservation.startTime,
        reservation.id,
      )
    ) {
      return {
        success: false as const,
        reason: "MACHINE_NOT_AVAILABLE" as const,
      };
    }
    await transaction.reservation.update({
      where: { id: reservation.id },
      data: {
        machineId,
        status: "REASSIGNED_FAULT",
        verificationCode: await newVerificationCode(transaction),
        maintenanceNotice: `Arızalı makine yerine ${replacement.name} (${replacement.code}) atandı.`,
      },
    });
    return { success: true as const, machine: replacement };
  });
}

export async function getSwapCandidates(
  userId: string,
  reservationId: string,
  now = new Date(),
) {
  const reservation = await prisma.reservation.findFirst({
    where: { id: reservationId, userId, status: { in: [...ACTIVE_STATUSES] } },
    select: {
      id: true,
      startTime: true,
      swapCount: true,
      machine: { select: { type: true } },
    },
  });
  if (
    !reservation ||
    reservation.swapCount >= 1 ||
    reservation.startTime.getTime() - now.getTime() < SWAP_NOTICE_MS
  ) {
    return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
  }
  const candidates = await prisma.reservation.findMany({
    where: {
      userId: { not: userId },
      status: { in: [...ACTIVE_STATUSES] },
      swapCount: { lt: 1 },
      machine: { type: reservation.machine.type },
      startTime: {
        gte: new Date(reservation.startTime.getTime() - 24 * 60 * 60_000),
        lt: new Date(reservation.startTime.getTime() + 24 * 60 * 60_000),
      },
    },
    select: {
      id: true,
      startTime: true,
      swapCount: true,
      machine: { select: { name: true, code: true, type: true } },
    },
    orderBy: { startTime: "asc" },
  });
  return {
    success: true as const,
    candidates: candidates.filter((candidate) =>
      canSwapPair({
        firstStart: reservation.startTime,
        secondStart: candidate.startTime,
        firstSwapCount: reservation.swapCount,
        secondSwapCount: candidate.swapCount,
        firstType: reservation.machine.type,
        secondType: candidate.machine.type,
        now,
      }),
    ),
  };
}

export async function createSwapRequest(
  userId: string,
  reservationId: string,
  targetReservationId: string,
  now = new Date(),
) {
  return prisma.$transaction(async (transaction) => {
    const [ownSnapshot, targetSnapshot] = await Promise.all([
      transaction.reservation.findFirst({
        where: {
          id: reservationId,
          userId,
          status: { in: [...ACTIVE_STATUSES] },
        },
        select: { id: true, userId: true },
      }),
      transaction.reservation.findUnique({
        where: { id: targetReservationId },
        select: { id: true, userId: true, machine: { select: { type: true } } },
      }),
    ]);
    if (!ownSnapshot || !targetSnapshot) {
      return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
    }
    const participantIds = [userId, targetSnapshot.userId].sort();
    await transaction.$queryRaw`SELECT "id" FROM "User" WHERE "id" IN (${Prisma.join(participantIds)}) ORDER BY "id" FOR UPDATE`;
    if (
      !(await residentIsActive(transaction, userId)) ||
      !(await residentIsActive(transaction, targetSnapshot.userId))
    ) {
      await recordDeniedAccess(transaction, userId, "swap:create");
      return { success: false as const, reason: "FORBIDDEN" as const };
    }
    const ids = [reservationId, targetReservationId].sort();
    await transaction.$queryRaw`SELECT "id" FROM "Reservation" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR UPDATE`;
    const [own, target] = await Promise.all([
      transaction.reservation.findFirst({
        where: { id: reservationId, userId },
        select: {
          id: true,
          userId: true,
          startTime: true,
          status: true,
          swapCount: true,
          machine: { select: { type: true } },
        },
      }),
      transaction.reservation.findUnique({
        where: { id: targetReservationId },
        select: {
          id: true,
          userId: true,
          startTime: true,
          status: true,
          swapCount: true,
          machine: { select: { type: true } },
        },
      }),
    ]);
    if (!own || !target || target.userId !== targetSnapshot.userId) {
      return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
    }
    if (
      target.userId === userId ||
      !ACTIVE_STATUSES.includes(
        target.status as (typeof ACTIVE_STATUSES)[number],
      ) ||
      !canSwapPair({
        firstStart: own.startTime,
        secondStart: target.startTime,
        firstSwapCount: own.swapCount,
        secondSwapCount: target.swapCount,
        firstType: own.machine.type,
        secondType: target.machine.type,
        now,
      })
    ) {
      return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
    }
    const pending = await transaction.swapRequest.findFirst({
      where: {
        status: "PENDING",
        expiresAt: { gt: now },
        OR: [
          { reservationId: own.id, targetReservationId: target.id },
          { reservationId: target.id, targetReservationId: own.id },
        ],
      },
      select: { id: true },
    });
    if (pending)
      return { success: false as const, reason: "SWAP_PENDING" as const };

    const expiresAt = getSwapRequestExpiry(
      now,
      own.startTime,
      target.startTime,
    );
    if (expiresAt <= now) {
      return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
    }
    const request = await transaction.swapRequest.create({
      data: {
        reservationId,
        targetReservationId,
        requestedById: userId,
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    });
    return { success: true as const, request };
  });
}

export async function respondToSwapRequest(
  userId: string,
  swapRequestId: string,
  decision: "ACCEPTED" | "REJECTED",
  now = new Date(),
) {
  return prisma.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT "id" FROM "SwapRequest" WHERE "id" = ${swapRequestId} FOR UPDATE`;
    const request = await transaction.swapRequest.findUnique({
      where: { id: swapRequestId },
      select: {
        id: true,
        reservationId: true,
        targetReservationId: true,
        status: true,
        expiresAt: true,
        requestedById: true,
        targetReservation: { select: { userId: true } },
      },
    });
    if (
      !request ||
      request.targetReservation.userId !== userId ||
      request.status !== "PENDING"
    ) {
      return { success: false as const, reason: "SWAP_NOT_PENDING" as const };
    }
    if (request.expiresAt <= now) {
      await transaction.swapRequest.update({
        where: { id: request.id },
        data: { status: "EXPIRED" },
      });
      return { success: false as const, reason: "SWAP_EXPIRED" as const };
    }
    if (decision === "REJECTED") {
      await transaction.swapRequest.update({
        where: { id: request.id },
        data: { status: "REJECTED" },
      });
      return { success: true as const };
    }

    const participantIds = [request.requestedById, userId].sort();
    await transaction.$queryRaw`SELECT "id" FROM "User" WHERE "id" IN (${Prisma.join(participantIds)}) ORDER BY "id" FOR UPDATE`;
    const ids = [request.reservationId, request.targetReservationId].sort();
    await transaction.$queryRaw`SELECT "id" FROM "Reservation" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR UPDATE`;
    const [first, second] = await Promise.all([
      transaction.reservation.findUnique({
        where: { id: request.reservationId },
        include: { machine: { select: { type: true } } },
      }),
      transaction.reservation.findUnique({
        where: { id: request.targetReservationId },
        include: { machine: { select: { type: true } } },
      }),
    ]);
    if (!first || !second) {
      return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
    }
    if (first.userId !== request.requestedById || second.userId !== userId) {
      return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
    }
    if (
      !(await residentIsActive(transaction, request.requestedById)) ||
      !(await residentIsActive(transaction, userId))
    ) {
      await recordDeniedAccess(transaction, userId, "swap:respond");
      return { success: false as const, reason: "FORBIDDEN" as const };
    }
    if (
      !ACTIVE_STATUSES.includes(
        first.status as (typeof ACTIVE_STATUSES)[number],
      ) ||
      !ACTIVE_STATUSES.includes(
        second.status as (typeof ACTIVE_STATUSES)[number],
      ) ||
      first.swapCount >= 1 ||
      second.swapCount >= 1 ||
      !canSwapPair({
        firstStart: first.startTime,
        secondStart: second.startTime,
        firstSwapCount: first.swapCount,
        secondSwapCount: second.swapCount,
        firstType: first.machine.type,
        secondType: second.machine.type,
        now,
      })
    ) {
      return { success: false as const, reason: "SWAP_NOT_ALLOWED" as const };
    }

    const firstCode = await newVerificationCode(transaction);
    const secondCode = await newVerificationCode(
      transaction,
      new Set([firstCode]),
    );
    await transaction.reservation.update({
      where: { id: first.id },
      data: {
        userId: second.userId,
        status: "SWAPPED",
        swapCount: { increment: 1 },
        verificationCode: firstCode,
      },
    });
    await transaction.reservation.update({
      where: { id: second.id },
      data: {
        userId: first.userId,
        status: "SWAPPED",
        swapCount: { increment: 1 },
        verificationCode: secondCode,
      },
    });
    await transaction.swapRequest.update({
      where: { id: request.id },
      data: { status: "ACCEPTED" },
    });
    await transaction.swapLog.create({
      data: {
        reservationId: first.id,
        targetReservationId: second.id,
        acceptedById: userId,
      },
    });
    return { success: true as const };
  });
}
