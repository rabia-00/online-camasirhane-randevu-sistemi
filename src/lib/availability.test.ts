import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateMachineAvailability,
  findNextAvailableSlot,
  getAvailabilityDayBounds,
  getAvailabilityTimeBounds,
  getAvailabilityWeekBounds,
} from "@/lib/availability";

const date = "2026-12-24";

test("recommends the earliest available dryer slot at or after washer completion", () => {
  const machines = [
    {
      code: "D-02",
      slots: calculateMachineAvailability({
        date,
        durationMinutes: 30,
        now: new Date("2026-12-23T00:00:00.000Z"),
        reservations: [],
      }),
    },
    {
      code: "D-01",
      slots: calculateMachineAvailability({
        date,
        durationMinutes: 30,
        now: new Date("2026-12-23T00:00:00.000Z"),
        reservations: [],
      }),
    },
  ];
  const recommendation = findNextAvailableSlot(
    machines,
    new Date("2026-12-24T05:10:00.000Z"),
  );

  assert.equal(
    recommendation?.slot.startTime.toISOString(),
    "2026-12-24T05:15:00.000Z",
  );
  assert.equal(recommendation?.machine.code, "D-01");
});

test("does not recommend an occupied or past dryer slot", () => {
  const machines = [
    {
      code: "D-01",
      slots: calculateMachineAvailability({
        date,
        durationMinutes: 60,
        now: new Date("2026-12-24T04:30:00.000Z"),
        reservations: [
          {
            startTime: new Date("2026-12-24T05:00:00.000Z"),
            endTime: new Date("2026-12-24T06:00:00.000Z"),
          },
        ],
      }),
    },
  ];
  const recommendation = findNextAvailableSlot(
    machines,
    new Date("2026-12-24T05:00:00.000Z"),
  );

  assert.equal(
    recommendation?.slot.startTime.toISOString(),
    "2026-12-24T06:15:00.000Z",
  );
});

test("returns no dryer recommendation when no eligible slot exists", () => {
  assert.equal(
    findNextAvailableSlot(
      [{ code: "D-01", slots: [] }],
      new Date("2026-12-24T05:00:00.000Z"),
    ),
    undefined,
  );
});

test("generates local workday slots and omits programs ending after closing", () => {
  const slots = calculateMachineAvailability({
    date,
    durationMinutes: 60,
    reservations: [],
    now: new Date("2026-12-23T00:00:00.000Z"),
  });

  assert.equal(slots[0].startTime.toISOString(), "2026-12-24T04:00:00.000Z");
  assert.equal(slots[0].endTime.toISOString(), "2026-12-24T05:00:00.000Z");
  assert.equal(
    slots[1].startTime.getTime() - slots[0].startTime.getTime(),
    15 * 60_000,
  );
  assert.equal(slots.at(-1)?.endTime.toISOString(), "2026-12-24T20:00:00.000Z");
  assert.ok(
    slots.every((slot) => slot.status === "AVAILABLE" && !slot.disabled),
  );
});

test("marks past slots disabled and reflects a booking buffer at both edges", () => {
  const reservation = {
    startTime: new Date("2026-12-24T08:00:00.000Z"),
    endTime: new Date("2026-12-24T09:00:00.000Z"),
  };
  const slots = calculateMachineAvailability({
    date,
    durationMinutes: 30,
    reservations: [reservation],
    now: new Date("2026-12-24T04:15:00.000Z"),
  });
  const beforeReservation = slots.find(
    (slot) => slot.startTime.toISOString() === "2026-12-24T07:30:00.000Z",
  );
  const withinBufferAfterReservation = slots.find(
    (slot) => slot.startTime.toISOString() === "2026-12-24T09:00:00.000Z",
  );
  const outsideBufferAfterReservation = slots.find(
    (slot) => slot.startTime.toISOString() === "2026-12-24T09:15:00.000Z",
  );

  assert.equal(slots[0].status, "PAST");
  assert.equal(slots[0].disabled, true);
  assert.equal(beforeReservation?.status, "OCCUPIED");
  assert.equal(withinBufferAfterReservation?.status, "OCCUPIED");
  assert.equal(outsideBufferAfterReservation?.status, "AVAILABLE");
  assert.equal(outsideBufferAfterReservation?.disabled, false);
});

test("supports different machine durations and configurable buffer intervals", () => {
  const reservation = {
    startTime: new Date("2026-12-24T05:00:00.000Z"),
    endTime: new Date("2026-12-24T06:00:00.000Z"),
  };
  const shortCycle = calculateMachineAvailability({
    date,
    durationMinutes: 30,
    reservations: [reservation],
    now: new Date("2026-12-23T00:00:00.000Z"),
    bufferMinutes: 0,
    slotIntervalMinutes: 30,
  });
  const longCycle = calculateMachineAvailability({
    date,
    durationMinutes: 120,
    reservations: [reservation],
    now: new Date("2026-12-23T00:00:00.000Z"),
    bufferMinutes: 30,
    slotIntervalMinutes: 60,
  });

  assert.equal(shortCycle[4].status, "AVAILABLE");
  assert.equal(shortCycle[4].endTime.toISOString(), "2026-12-24T06:30:00.000Z");
  assert.equal(longCycle[0].status, "OCCUPIED");
  assert.equal(longCycle[0].endTime.toISOString(), "2026-12-24T06:00:00.000Z");
  assert.equal(
    longCycle.at(-1)?.endTime.toISOString(),
    "2026-12-24T20:00:00.000Z",
  );
});

test("calculates local calendar day bounds in the configured time zone", () => {
  const bounds = getAvailabilityDayBounds(date);
  assert.equal(bounds.start.toISOString(), "2026-12-23T21:00:00.000Z");
  assert.equal(bounds.end.toISOString(), "2026-12-24T21:00:00.000Z");
});

test("calculates local opening hours and Monday-to-Monday quota bounds", () => {
  const hours = getAvailabilityTimeBounds(date);
  const week = getAvailabilityWeekBounds(date);

  assert.equal(hours.start.toISOString(), "2026-12-24T04:00:00.000Z");
  assert.equal(hours.end.toISOString(), "2026-12-24T20:00:00.000Z");
  assert.equal(week.start.toISOString(), "2026-12-20T21:00:00.000Z");
  assert.equal(week.end.toISOString(), "2026-12-27T21:00:00.000Z");
});

test("generates slots for the requested date rather than reusing another day", () => {
  const nextDaySlots = calculateMachineAvailability({
    date: "2026-12-25",
    durationMinutes: 45,
    reservations: [],
    now: new Date("2026-12-23T00:00:00.000Z"),
  });

  assert.equal(
    nextDaySlots[0].startTime.toISOString(),
    "2026-12-25T04:00:00.000Z",
  );
  assert.equal(
    nextDaySlots[0].endTime.toISOString(),
    "2026-12-25T04:45:00.000Z",
  );
});

test("rejects malformed dates and invalid slot configuration", () => {
  assert.throws(() =>
    calculateMachineAvailability({
      date: "2026-02-30",
      durationMinutes: 30,
      reservations: [],
    }),
  );
  assert.throws(() =>
    calculateMachineAvailability({
      date,
      durationMinutes: 30,
      reservations: [],
      bufferMinutes: -1,
    }),
  );
});
