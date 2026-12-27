import assert from "node:assert/strict";
import test from "node:test";

import {
  canCancelReservation,
  canCheckInReservation,
  hasReachedNoShowPenaltyThreshold,
  hasReachedMonthlyReservationQuota,
  isNoShowDue,
} from "@/lib/reservation-policy";

const startTime = new Date("2026-12-25T10:00:00.000Z");

test("allows four monthly reservations per machine type and blocks the next one", () => {
  assert.equal(hasReachedMonthlyReservationQuota(3), false);
  assert.equal(hasReachedMonthlyReservationQuota(4), true);
});

test("allows cancellation exactly 30 minutes before a reservation", () => {
  assert.equal(
    canCancelReservation(startTime, new Date("2026-12-25T09:30:00.000Z")),
    true,
  );
});

test("rejects cancellation less than 30 minutes before or after start", () => {
  assert.equal(
    canCancelReservation(startTime, new Date("2026-12-25T09:30:00.001Z")),
    false,
  );
  assert.equal(
    canCancelReservation(startTime, new Date("2026-12-25T10:00:00.000Z")),
    false,
  );
});

test("allows check-in at the start and through the exact 15-minute boundary", () => {
  assert.equal(canCheckInReservation(startTime, startTime), true);
  assert.equal(
    canCheckInReservation(
      startTime,
      new Date(startTime.getTime() + 15 * 60_000),
    ),
    true,
  );
  assert.equal(
    isNoShowDue(startTime, new Date(startTime.getTime() + 15 * 60_000)),
    false,
  );
  assert.equal(
    isNoShowDue(startTime, new Date(startTime.getTime() + 15 * 60_000 + 1)),
    true,
  );
});

test("applies the no-show threshold only to the last 30 days", () => {
  const now = new Date("2026-12-25T10:00:00.000Z");
  assert.equal(
    hasReachedNoShowPenaltyThreshold(
      [
        new Date("2026-12-01T10:00:00.000Z"),
        new Date("2026-12-24T10:00:00.000Z"),
      ],
      now,
    ),
    true,
  );
  assert.equal(
    hasReachedNoShowPenaltyThreshold(
      [
        new Date("2026-11-24T09:59:59.999Z"),
        new Date("2026-12-24T10:00:00.000Z"),
      ],
      now,
    ),
    false,
  );
});
