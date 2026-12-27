import assert from "node:assert/strict";
import test from "node:test";

import {
  calculateMachineAvailability,
  findNextAvailableSlot,
  getAvailabilityDayBounds,
  getAvailabilityMonthBounds,
  getAvailabilityTimeBounds,
  getAvailabilityWeekBounds,
  getReservationDateBounds,
  isReservationDateAllowed,
} from "@/lib/availability";

const date = "2026-12-24";

test("limits reservations to today and the next two Istanbul calendar days", () => {
  const now = new Date("2026-12-25T21:30:00.000Z");
  const bounds = getReservationDateBounds(now);

  assert.deepEqual(bounds, {
    minDate: "2026-12-26",
    maxDate: "2026-12-28",
  });
  assert.equal(isReservationDateAllowed("2026-12-26", now), true);
  assert.equal(isReservationDateAllowed("2026-12-28", now), true);
  assert.equal(isReservationDateAllowed("2026-12-25", now), false);
  assert.equal(isReservationDateAllowed("2026-12-29", now), false);
  assert.equal(isReservationDateAllowed("not-a-date", now), false);
});

test("recommends the earliest available dryer slot at or after washer completion", () => {
  const machines = [
    {
      code: "D-02",
      slots: calculateMachineAvailability({
        date,
        now: new Date("2026-12-23T00:00:00.000Z"),
        reservations: [],
      }),
    },
    {
      code: "D-01",
      slots: calculateMachineAvailability({
        date,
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
    "2026-12-24T05:10:00.000Z",
  );
  assert.equal(recommendation?.machine.code, "D-01");
});

test("does not recommend an occupied or past dryer slot", () => {
  const machines = [
    {
      code: "D-01",
      slots: calculateMachineAvailability({
        date,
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
    "2026-12-24T06:20:00.000Z",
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
    reservations: [],
    now: new Date("2026-12-23T00:00:00.000Z"),
  });

  assert.equal(slots[0].startTime.toISOString(), "2026-12-24T04:00:00.000Z");
  assert.equal(slots[0].endTime.toISOString(), "2026-12-24T05:00:00.000Z");
  assert.deepEqual(
    slots.slice(0, 4).map((slot) => slot.startTime.toISOString()),
    [
      "2026-12-24T04:00:00.000Z",
      "2026-12-24T05:10:00.000Z",
      "2026-12-24T06:20:00.000Z",
      "2026-12-24T07:30:00.000Z",
    ],
  );
  assert.equal(
    slots[1].startTime.getTime() - slots[0].startTime.getTime(),
    70 * 60_000,
  );
  assert.equal(
    slots.at(-1)?.startTime.toISOString(),
    "2026-12-24T18:00:00.000Z",
  );
  assert.equal(slots.at(-1)?.endTime.toISOString(), "2026-12-24T19:00:00.000Z");
  assert.ok(
    slots.every((slot) => slot.status === "AVAILABLE" && !slot.disabled),
  );
});

test("applies the 70-minute occupied interval at both edges", () => {
  const reservation = {
    startTime: new Date("2026-12-24T05:10:00.000Z"),
    endTime: new Date("2026-12-24T06:10:00.000Z"),
  };
  const slots = calculateMachineAvailability({
    date,
    reservations: [reservation],
    now: new Date("2026-12-24T03:00:00.000Z"),
  });
  const adjacentBefore = slots.find(
    (slot) => slot.startTime.toISOString() === "2026-12-24T04:00:00.000Z",
  );
  const occupiedReservation = slots.find(
    (slot) => slot.startTime.toISOString() === "2026-12-24T05:10:00.000Z",
  );
  const adjacentAfter = slots.find(
    (slot) => slot.startTime.toISOString() === "2026-12-24T06:20:00.000Z",
  );

  assert.equal(adjacentBefore?.status, "AVAILABLE");
  assert.equal(occupiedReservation?.status, "OCCUPIED");
  assert.equal(adjacentAfter?.status, "AVAILABLE");
});

test("does not offer a slot unless the full 70-minute block fits before closing", () => {
  const slots = calculateMachineAvailability({
    date,
    reservations: [],
    now: new Date("2026-12-23T00:00:00.000Z"),
  });

  assert.ok(
    slots.every(
      (slot) =>
        slot.startTime.getTime() + 70 * 60_000 <=
        getAvailabilityTimeBounds(date).end.getTime(),
    ),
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

test("calculates local month bounds across calendar years", () => {
  const decemberBounds = getAvailabilityMonthBounds("2026-12-24");
  const januaryBounds = getAvailabilityMonthBounds("2027-01-09");

  assert.equal(decemberBounds.start.toISOString(), "2026-11-30T21:00:00.000Z");
  assert.equal(decemberBounds.end.toISOString(), "2026-12-31T21:00:00.000Z");
  assert.equal(januaryBounds.start.toISOString(), "2026-12-31T21:00:00.000Z");
  assert.equal(januaryBounds.end.toISOString(), "2027-01-31T21:00:00.000Z");
});

test("generates slots for the requested date rather than reusing another day", () => {
  const nextDaySlots = calculateMachineAvailability({
    date: "2026-12-25",
    reservations: [],
    now: new Date("2026-12-23T00:00:00.000Z"),
  });

  assert.equal(
    nextDaySlots[0].startTime.toISOString(),
    "2026-12-25T04:00:00.000Z",
  );
  assert.equal(
    nextDaySlots[0].endTime.toISOString(),
    "2026-12-25T05:00:00.000Z",
  );
});

test("rejects malformed dates", () => {
  assert.throws(() =>
    calculateMachineAvailability({
      date: "2026-02-30",
      reservations: [],
    }),
  );
});
