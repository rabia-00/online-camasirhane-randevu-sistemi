import assert from "node:assert/strict";
import test from "node:test";

import {
  canSwapPair,
  getSwapRequestExpiry,
  isSameLaundryDate,
} from "@/lib/swap-policy";

const now = new Date("2026-12-27T09:00:00.000Z");

test("swap eligibility allows different blocks but never crosses Istanbul dates", () => {
  const firstStart = new Date("2026-12-27T12:00:00.000Z");
  const sameDayStart = new Date("2026-12-27T15:00:00.000Z");
  const nextDayStart = new Date("2026-12-28T12:00:00.000Z");

  assert.equal(isSameLaundryDate(firstStart, sameDayStart), true);
  assert.equal(isSameLaundryDate(firstStart, nextDayStart), false);
  assert.equal(
    canSwapPair({
      firstStart,
      secondStart: sameDayStart,
      firstSwapCount: 0,
      secondSwapCount: 0,
      firstType: "WASHER",
      secondType: "WASHER",
      now,
    }),
    true,
  );
  assert.equal(
    canSwapPair({
      firstStart,
      secondStart: nextDayStart,
      firstSwapCount: 0,
      secondSwapCount: 0,
      firstType: "WASHER",
      secondType: "WASHER",
      now,
    }),
    false,
  );
  assert.equal(
    canSwapPair({
      firstStart,
      secondStart: sameDayStart,
      firstSwapCount: 1,
      secondSwapCount: 0,
      firstType: "WASHER",
      secondType: "WASHER",
      now,
    }),
    false,
  );
  assert.equal(
    canSwapPair({
      firstStart: new Date(now.getTime() + 29 * 60_000),
      secondStart: sameDayStart,
      firstSwapCount: 0,
      secondSwapCount: 0,
      firstType: "WASHER",
      secondType: "WASHER",
      now,
    }),
    false,
  );
  assert.equal(
    canSwapPair({
      firstStart,
      secondStart: sameDayStart,
      firstSwapCount: 0,
      secondSwapCount: 0,
      firstType: "WASHER",
      secondType: "DRYER",
      now,
    }),
    false,
  );
});

test("swap requests expire at the earlier of 15 minutes or the 30-minute cutoff", () => {
  const firstStart = new Date(now.getTime() + 60 * 60_000);
  const secondStart = new Date(now.getTime() + 45 * 60_000);
  assert.equal(
    getSwapRequestExpiry(now, firstStart, secondStart).getTime(),
    now.getTime() + 15 * 60_000,
  );
  assert.equal(
    getSwapRequestExpiry(
      now,
      new Date(now.getTime() + 40 * 60_000),
      firstStart,
    ).getTime(),
    now.getTime() + 10 * 60_000,
  );
});
