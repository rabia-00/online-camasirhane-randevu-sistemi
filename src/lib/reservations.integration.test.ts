import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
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
import { reservationRequestSchema } from "@/lib/reservation-schemas";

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

test.after(async () => {
  await prisma.$disconnect();
});
