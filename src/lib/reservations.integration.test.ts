import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import test from "node:test";

import { MachineType, PrismaClient, Role } from "@prisma/client";

import {
  getDailyAvailability,
  getAvailabilityTimeBounds,
  LAUNDRY_SCHEDULE,
} from "@/lib/availability";
import {
  cancelReservation,
  checkInReservation,
  createReservation,
  processNoShowReservations,
} from "@/lib/reservations";
import {
  createMaintenanceReport,
  updateMaintenanceReportStatus,
} from "@/lib/maintenance";
import {
  getNotificationPage,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  processReservationNotifications,
} from "@/lib/notifications";
import { reservationRequestSchema } from "@/lib/reservation-schemas";
import { consumeRateLimit } from "@/lib/rate-limit";

const prisma = new PrismaClient();

function futureDate() {
  const date = new Date(Date.now() + 14 * 24 * 60 * 60_000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: LAUNDRY_SCHEDULE.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

async function createFixtures({
  userCount = 1,
  weeklyQuota = 2,
  penaltyUntil,
}: {
  userCount?: number;
  weeklyQuota?: number;
  penaltyUntil?: Date;
} = {}) {
  const suffix = randomUUID();
  const users = await Promise.all(
    Array.from({ length: userCount }, (_, index) =>
      prisma.user.create({
        data: {
          fullName: `Faz 7 Test ${index}`,
          email: `phase7-${suffix}-${index}@example.test`,
          passwordHash: "integration-test-only",
          blockNumber: "T",
          apartmentNumber: String(index + 1),
          role: Role.RESIDENT,
          weeklyQuota,
          penaltyUntil,
        },
      }),
    ),
  );
  const machines = await Promise.all(
    [
      MachineType.WASHER,
      MachineType.WASHER,
      MachineType.WASHER,
      MachineType.DRYER,
    ].map((type, index) =>
      prisma.machine.create({
        data: {
          code: `P7-${suffix.slice(0, 8)}-${index}`,
          name: `Faz 7 test makinesi ${index}`,
          type,
          capacityKg: 8,
          durationMinutes: 60,
        },
      }),
    ),
  );

  return {
    users,
    washers: machines.filter((machine) => machine.type === MachineType.WASHER),
    dryer: machines.find((machine) => machine.type === MachineType.DRYER)!,
    date: futureDate(),
    async cleanup() {
      await prisma.reservation.deleteMany({
        where: {
          OR: [
            { userId: { in: users.map((user) => user.id) } },
            { machineId: { in: machines.map((machine) => machine.id) } },
          ],
        },
      });
      await prisma.user.deleteMany({
        where: { id: { in: users.map((user) => user.id) } },
      });
      await prisma.machine.deleteMany({
        where: { id: { in: machines.map((machine) => machine.id) } },
      });
    },
  };
}

function request(machineId: string, date: string, minutesAfterOpening: number) {
  const opening = getAvailabilityTimeBounds(date).start;
  const startTime = new Date(
    opening.getTime() + minutesAfterOpening * 60_000,
  ).toISOString();
  return reservationRequestSchema.parse({ machineId, date, startTime });
}

test("enforces the rate limit window atomically and resets expired windows", async (t) => {
  const scope = `phase14:test:${randomUUID()}`;
  const identifier = randomUUID();
  const emailKey = createHash("sha256")
    .update(`${scope}:${identifier}`)
    .digest("hex");
  t.after(() => prisma.loginAttempt.deleteMany({ where: { emailKey } }));

  assert.equal(await consumeRateLimit(scope, identifier, 2, 60_000), true);
  assert.equal(await consumeRateLimit(scope, identifier, 2, 60_000), true);
  assert.equal(await consumeRateLimit(scope, identifier, 2, 60_000), false);

  await prisma.loginAttempt.update({
    where: { emailKey },
    data: { windowStartedAt: new Date(Date.now() - 2 * 60_000) },
  });
  assert.equal(await consumeRateLimit(scope, identifier, 2, 60_000), true);
});

test("allows only one of concurrent requests for the same machine and slot", async (t) => {
  const fixtures = await createFixtures({ userCount: 2 });
  t.after(() => fixtures.cleanup());

  const results = await Promise.all(
    fixtures.users.map((user) =>
      createReservation(
        user.id,
        request(fixtures.washers[0].id, fixtures.date, 120),
      ),
    ),
  );

  assert.equal(results.filter((result) => result.success).length, 1);
  assert.deepEqual(
    results.filter((result) => !result.success).map((result) => result.reason),
    ["MACHINE_CONFLICT"],
  );

  const firstSlotRetry = await createReservation(
    fixtures.users[1].id,
    request(fixtures.washers[0].id, fixtures.date, 180),
  );
  const bufferBoundary = await createReservation(
    fixtures.users[1].id,
    request(fixtures.washers[0].id, fixtures.date, 195),
  );
  assert.deepEqual(firstSlotRetry, {
    success: false,
    reason: "MACHINE_CONFLICT",
  });
  assert.equal(bufferBoundary.success, true);
});

test("serializes concurrent reservations against the same weekly quota", async (t) => {
  const fixtures = await createFixtures({ weeklyQuota: 1 });
  t.after(() => fixtures.cleanup());

  const results = await Promise.all([
    createReservation(
      fixtures.users[0].id,
      request(fixtures.washers[0].id, fixtures.date, 120),
    ),
    createReservation(
      fixtures.users[0].id,
      request(fixtures.washers[1].id, fixtures.date, 300),
    ),
  ]);

  assert.equal(results.filter((result) => result.success).length, 1);
  assert.deepEqual(
    results.filter((result) => !result.success).map((result) => result.reason),
    ["WEEKLY_QUOTA"],
  );
});

test("enforces weekly per-type quota and excludes cancelled reservations", async (t) => {
  const fixtures = await createFixtures({ weeklyQuota: 2 });
  t.after(() => fixtures.cleanup());

  const first = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  const second = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[1].id, fixtures.date, 300),
  );
  const third = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[2].id, fixtures.date, 480),
  );
  const dryerReservation = await createReservation(
    fixtures.users[0].id,
    request(fixtures.dryer.id, fixtures.date, 120),
  );

  assert.equal(first.success, true);
  assert.equal(second.success, true);
  assert.deepEqual(third, { success: false, reason: "WEEKLY_QUOTA" });
  assert.equal(dryerReservation.success, true);

  if (first.success) {
    await prisma.reservation.update({
      where: { id: first.reservationId },
      data: { status: "CANCELLED" },
    });
  }
  const afterCancellation = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[2].id, fixtures.date, 480),
  );
  assert.equal(afterCancellation.success, true);
});

test("cancels an eligible reservation, frees its slot, and returns quota", async (t) => {
  const fixtures = await createFixtures({ weeklyQuota: 1 });
  t.after(() => fixtures.cleanup());

  const first = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  assert.equal(first.success, true);
  if (!first.success) return;

  const cancelled = await cancelReservation(
    fixtures.users[0].id,
    first.reservationId,
  );
  assert.deepEqual(cancelled, { success: true });

  const reservation = await prisma.reservation.findUnique({
    where: { id: first.reservationId },
    select: { status: true },
  });
  assert.equal(reservation?.status, "CANCELLED");

  const availability = await getDailyAvailability(
    fixtures.date,
    MachineType.WASHER,
    new Date(),
  );
  const releasedSlot = availability.machines
    .find((machine) => machine.id === fixtures.washers[0].id)
    ?.slots.find(
      (slot) =>
        slot.startTime.getTime() ===
        getAvailabilityTimeBounds(fixtures.date).start.getTime() + 120 * 60_000,
    );
  assert.equal(releasedSlot?.status, "AVAILABLE");

  const replacement = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  assert.equal(replacement.success, true);
});

test("blocks active penalties and overlapping reservations on another washer", async (t) => {
  const fixtures = await createFixtures({
    penaltyUntil: new Date(Date.now() + 60 * 60_000),
  });
  t.after(() => fixtures.cleanup());

  const penalized = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  assert.deepEqual(penalized, { success: false, reason: "PENALTY_ACTIVE" });

  await prisma.user.update({
    where: { id: fixtures.users[0].id },
    data: { penaltyUntil: null },
  });
  const first = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  const overlapping = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[1].id, fixtures.date, 120),
  );

  assert.equal(first.success, true);
  assert.deepEqual(overlapping, {
    success: false,
    reason: "WASHER_CONFLICT",
  });
});

test("creates unique six-digit codes and checks in only with the right code in time", async (t) => {
  const fixtures = await createFixtures();
  t.after(() => fixtures.cleanup());

  const first = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  const second = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[1].id, fixtures.date, 300),
  );
  assert.equal(first.success, true);
  assert.equal(second.success, true);
  if (!first.success || !second.success) return;

  const [reservation, otherReservation] = await Promise.all([
    prisma.reservation.findUniqueOrThrow({
      where: { id: first.reservationId },
      select: { startTime: true, checkInCode: true },
    }),
    prisma.reservation.findUniqueOrThrow({
      where: { id: second.reservationId },
      select: { checkInCode: true },
    }),
  ]);
  assert.match(reservation.checkInCode, /^\d{6}$/);
  assert.notEqual(reservation.checkInCode, otherReservation.checkInCode);

  const beforeStart = new Date(reservation.startTime.getTime() - 1);
  const checkInStart = reservation.startTime;
  const graceBoundary = new Date(reservation.startTime.getTime() + 15 * 60_000);
  assert.deepEqual(
    await checkInReservation(
      fixtures.users[0].id,
      first.reservationId,
      reservation.checkInCode,
      beforeStart,
    ),
    { success: false, reason: "CHECK_IN_WINDOW_NOT_OPEN" },
  );
  assert.deepEqual(
    await checkInReservation(
      fixtures.users[0].id,
      first.reservationId,
      "000000",
      checkInStart,
    ),
    { success: false, reason: "INVALID_CONFIRMATION_CODE" },
  );
  assert.deepEqual(
    await checkInReservation(
      fixtures.users[0].id,
      first.reservationId,
      reservation.checkInCode,
      graceBoundary,
    ),
    { success: true },
  );
  assert.deepEqual(
    await checkInReservation(
      fixtures.users[0].id,
      first.reservationId,
      reservation.checkInCode,
      graceBoundary,
    ),
    { success: false, reason: "ALREADY_CHECKED_IN" },
  );
});

test("marks missed reservations no-show, frees slots, and applies the 7-day penalty", async (t) => {
  const fixtures = await createFixtures({ userCount: 2, weeklyQuota: 3 });
  t.after(() => fixtures.cleanup());

  const firstMissed = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  const secondMissed = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[1].id, fixtures.date, 300),
  );
  const singleMissed = await createReservation(
    fixtures.users[1].id,
    request(fixtures.dryer.id, fixtures.date, 120),
  );
  assert.equal(firstMissed.success, true);
  assert.equal(secondMissed.success, true);
  assert.equal(singleMissed.success, true);
  if (!firstMissed.success || !secondMissed.success || !singleMissed.success) {
    return;
  }

  const firstStart =
    getAvailabilityTimeBounds(fixtures.date).start.getTime() + 120 * 60_000;
  const secondStart =
    getAvailabilityTimeBounds(fixtures.date).start.getTime() + 300 * 60_000;
  const now = new Date(secondStart + 15 * 60_000 + 1);

  const result = await processNoShowReservations(now);
  assert.deepEqual(result, { processedCount: 3, penalizedUserCount: 1 });
  const [missedStatuses, penalizedUser, unpenalizedUser] = await Promise.all([
    prisma.reservation.findMany({
      where: {
        id: { in: [firstMissed.reservationId, secondMissed.reservationId] },
      },
      select: { status: true },
    }),
    prisma.user.findUniqueOrThrow({
      where: { id: fixtures.users[0].id },
      select: { penaltyUntil: true },
    }),
    prisma.user.findUniqueOrThrow({
      where: { id: fixtures.users[1].id },
      select: { penaltyUntil: true },
    }),
  ]);
  assert.deepEqual(
    missedStatuses.map(({ status }) => status),
    ["NO_SHOW", "NO_SHOW"],
  );
  assert.equal(
    penalizedUser.penaltyUntil?.getTime(),
    now.getTime() + 7 * 24 * 60 * 60_000,
  );
  assert.equal(unpenalizedUser.penaltyUntil, null);
  assert.deepEqual(await processNoShowReservations(now), {
    processedCount: 0,
    penalizedUserCount: 0,
  });

  const availability = await getDailyAvailability(
    fixtures.date,
    MachineType.WASHER,
    new Date(firstStart - 1),
  );
  const releasedSlot = availability.machines
    .find((machine) => machine.id === fixtures.washers[0].id)
    ?.slots.find((slot) => slot.startTime.getTime() === firstStart);
  assert.equal(releasedSlot?.status, "AVAILABLE");

  const replacement = await createReservation(
    fixtures.users[1].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  assert.equal(replacement.success, true);
});

test("closes a critically reported machine, moves its booking, and reactivates it when resolved", async (t) => {
  const fixtures = await createFixtures();
  t.after(() => fixtures.cleanup());

  const booking = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  assert.equal(booking.success, true);
  if (!booking.success) return;

  const report = await createMaintenanceReport(fixtures.users[0].id, {
    machineId: fixtures.washers[0].id,
    category: "NOT_SPINNING",
    severity: "CRITICAL",
    description: "Makine sıkma programında çalışmıyor.",
  });
  assert.equal(report.success, true);
  if (!report.success) return;

  const [machine, reservation] = await Promise.all([
    prisma.machine.findUniqueOrThrow({
      where: { id: fixtures.washers[0].id },
      select: { status: true },
    }),
    prisma.reservation.findUniqueOrThrow({
      where: { id: booking.reservationId },
      select: { machineId: true, status: true, maintenanceNotice: true },
    }),
  ]);
  assert.equal(machine.status, "OUT_OF_ORDER");
  assert.equal(reservation.machineId, fixtures.washers[1].id);
  assert.equal(reservation.status, "CONFIRMED");
  assert.match(reservation.maintenanceNotice ?? "", /aktarıldı/);
  assert.equal(report.relocatedReservations, 1);
  assert.equal(report.cancelledReservations, 0);

  const resolution = await updateMaintenanceReportStatus(
    report.reportId,
    "RESOLVED",
  );
  assert.deepEqual(resolution, {
    success: true,
    machineReactivated: true,
  });
  assert.equal(
    (
      await prisma.machine.findUniqueOrThrow({
        where: { id: fixtures.washers[0].id },
        select: { status: true },
      })
    ).status,
    "ACTIVE",
  );
});

test("records a non-critical fault without closing the machine", async (t) => {
  const fixtures = await createFixtures();
  t.after(() => fixtures.cleanup());

  const report = await createMaintenanceReport(fixtures.users[0].id, {
    machineId: fixtures.washers[0].id,
    category: "WATER_NOT_FILLING",
    severity: "NON_CRITICAL",
    description: "Su girişi zaman zaman yavaşlıyor.",
  });
  assert.equal(report.success, true);

  const [machine, savedReport] = await Promise.all([
    prisma.machine.findUniqueOrThrow({
      where: { id: fixtures.washers[0].id },
      select: { status: true },
    }),
    report.success
      ? prisma.maintenanceReport.findUniqueOrThrow({
          where: { id: report.reportId },
          select: { status: true, severity: true },
        })
      : Promise.resolve(null),
  ]);
  assert.equal(machine.status, "ACTIVE");
  assert.equal(savedReport?.status, "OPEN");
  assert.equal(savedReport?.severity, "NON_CRITICAL");
});

test("cancels a critical-report booking with a notice when no alternative machine is available", async (t) => {
  const fixtures = await createFixtures();
  const otherWashers = await prisma.machine.findMany({
    where: { type: MachineType.WASHER, id: { not: fixtures.washers[0].id } },
    select: { id: true, status: true },
  });
  t.after(async () => {
    try {
      await Promise.all(
        otherWashers.map(({ id, status }) =>
          prisma.machine.update({ where: { id }, data: { status } }),
        ),
      );
    } finally {
      await fixtures.cleanup();
    }
  });
  await prisma.machine.updateMany({
    where: { id: { in: otherWashers.map(({ id }) => id) } },
    data: { status: "OUT_OF_ORDER" },
  });
  const fixtureAlternatives = await prisma.machine.findMany({
    where: { id: { in: fixtures.washers.slice(1).map(({ id }) => id) } },
    select: { status: true },
  });
  assert.equal(fixtureAlternatives.length, 2);
  assert.equal(
    fixtureAlternatives.every(({ status }) => status === "OUT_OF_ORDER"),
    true,
  );

  const booking = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  assert.equal(booking.success, true);
  if (!booking.success) return;

  const report = await createMaintenanceReport(fixtures.users[0].id, {
    machineId: fixtures.washers[0].id,
    category: "DOOR_LOCK_FAILURE",
    severity: "CRITICAL",
    description: "Makinenin kapağı kilitlenmiyor.",
  });
  assert.equal(report.success, true);
  if (!report.success) return;
  assert.equal(report.relocatedReservations, 0);
  assert.equal(report.cancelledReservations, 1);

  const reservation = await prisma.reservation.findUniqueOrThrow({
    where: { id: booking.reservationId },
    select: { status: true, maintenanceNotice: true },
  });
  assert.equal(reservation.status, "CANCELLED");
  assert.match(reservation.maintenanceNotice ?? "", /iptal edildi/);
  assert.equal(
    await prisma.notification.count({
      where: {
        reservationId: booking.reservationId,
        userId: fixtures.users[0].id,
        type: "MAINTENANCE_CANCELLATION",
      },
    }),
    1,
  );
});

test("creates idempotent reservation notifications with scoped read actions and keyset pagination", async (t) => {
  const fixtures = await createFixtures({ userCount: 2 });
  t.after(() => fixtures.cleanup());

  const booking = await createReservation(
    fixtures.users[0].id,
    request(fixtures.washers[0].id, fixtures.date, 120),
  );
  assert.equal(booking.success, true);
  if (!booking.success) return;

  const confirmation = await prisma.notification.findFirstOrThrow({
    where: {
      reservationId: booking.reservationId,
      type: "RESERVATION_CONFIRMED",
    },
  });
  assert.equal(confirmation.userId, fixtures.users[0].id);

  const reservation = await prisma.reservation.findUniqueOrThrow({
    where: { id: booking.reservationId },
    select: { startTime: true },
  });
  const reminderTime = new Date(reservation.startTime.getTime() - 15 * 60_000);
  const reminderCandidates = await prisma.reservation.findMany({
    where: {
      id: booking.reservationId,
      status: "CONFIRMED",
      checkedInAt: null,
      startTime: {
        gt: reminderTime,
        lte: new Date(reminderTime.getTime() + 15 * 60_000),
      },
    },
    select: { id: true },
  });
  assert.equal(reminderCandidates.length, 1);
  assert.deepEqual(await processReservationNotifications(reminderTime), {
    remindersCreated: 1,
    completionsCreated: 0,
  });
  assert.deepEqual(await processReservationNotifications(reminderTime), {
    remindersCreated: 0,
    completionsCreated: 0,
  });

  const syntheticNotifications = Array.from({ length: 21 }, (_, index) => ({
    userId: fixtures.users[0].id,
    type: "RESERVATION_CONFIRMED" as const,
    eventKey: `pagination-test:${fixtures.users[0].id}:${index}`,
    title: `Sayfalama bildirimi ${index}`,
    message: "Sayfalama doğrulaması.",
  }));
  await prisma.notification.createMany({ data: syntheticNotifications });

  const firstPage = await getNotificationPage(fixtures.users[0].id);
  assert.equal(firstPage.notifications.length, 20);
  assert.notEqual(firstPage.nextCursor, null);
  const secondPage = await getNotificationPage(fixtures.users[0].id, {
    id: firstPage.nextCursor!.id,
    createdAt: new Date(firstPage.nextCursor!.createdAt),
  });
  assert.equal(secondPage.notifications.length, 3);
  assert.equal(
    new Set([
      ...firstPage.notifications.map(({ id }) => id),
      ...secondPage.notifications.map(({ id }) => id),
    ]).size,
    23,
  );

  const targetNotification = firstPage.notifications[0];
  assert.equal(
    (await markNotificationAsRead(fixtures.users[1].id, targetNotification.id))
      .count,
    0,
  );
  assert.equal(
    (await markNotificationAsRead(fixtures.users[0].id, targetNotification.id))
      .count,
    1,
  );
  assert.equal(
    (await markAllNotificationsAsRead(fixtures.users[0].id)).count,
    22,
  );
  assert.equal(
    await prisma.notification.count({
      where: { userId: fixtures.users[0].id, readAt: null },
    }),
    0,
  );

  const completedAt = new Date();
  await prisma.reservation.update({
    where: { id: booking.reservationId },
    data: {
      startTime: new Date(completedAt.getTime() - 90 * 60_000),
      endTime: new Date(completedAt.getTime() - 30 * 60_000),
      checkedInAt: new Date(completedAt.getTime() - 90 * 60_000),
    },
  });
  assert.deepEqual(await processReservationNotifications(completedAt), {
    remindersCreated: 0,
    completionsCreated: 1,
  });
  assert.deepEqual(await processReservationNotifications(completedAt), {
    remindersCreated: 0,
    completionsCreated: 0,
  });
  assert.equal(
    (
      await prisma.reservation.findUniqueOrThrow({
        where: { id: booking.reservationId },
        select: { status: true },
      })
    ).status,
    "COMPLETED",
  );
  assert.equal(
    await prisma.notification.count({
      where: {
        reservationId: booking.reservationId,
        type: "WASHING_COMPLETED",
      },
    }),
    1,
  );
});

test.after(async () => {
  await prisma.$disconnect();
});
