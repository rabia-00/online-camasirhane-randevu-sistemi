import assert from "node:assert/strict";
import test from "node:test";

import { canCancelReservation } from "@/lib/reservation-policy";

const startTime = new Date("2026-12-25T10:00:00.000Z");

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
