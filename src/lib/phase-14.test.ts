import { describe, expect, it } from "vitest";

import { calculateMachineAvailability } from "./availability";
import {
  canCheckInReservation,
  hasReachedNoShowPenaltyThreshold,
  hasReachedWeeklyQuota,
  isNoShowDue,
} from "./reservation-policy";
import { getReservationResultMessage } from "./reservation-messages";

describe("Faz 14 randevu kuralları", () => {
  it("calculates schedule slots and marks conflicts including the buffer", () => {
    const reservation = {
      startTime: new Date("2026-12-24T08:00:00.000Z"),
      endTime: new Date("2026-12-24T09:00:00.000Z"),
    };
    const slots = calculateMachineAvailability({
      date: "2026-12-24",
      durationMinutes: 30,
      reservations: [reservation],
      now: new Date("2026-12-24T04:00:00.000Z"),
    });

    expect(slots[0].startTime.toISOString()).toBe("2026-12-24T04:00:00.000Z");
    expect(
      slots.find(
        (slot) => slot.startTime.toISOString() === "2026-12-24T07:30:00.000Z",
      )?.status,
    ).toBe("OCCUPIED");
    expect(
      slots.find(
        (slot) => slot.startTime.toISOString() === "2026-12-24T09:00:00.000Z",
      )?.status,
    ).toBe("OCCUPIED");
    expect(
      slots.find(
        (slot) => slot.startTime.toISOString() === "2026-12-24T09:15:00.000Z",
      )?.status,
    ).toBe("AVAILABLE");
  });

  it("enforces weekly quota at the exact limit", () => {
    expect(hasReachedWeeklyQuota(1, 2)).toBe(false);
    expect(hasReachedWeeklyQuota(2, 2)).toBe(true);
  });

  it("allows check-in through the grace-period boundary only", () => {
    const startTime = new Date("2026-12-25T10:00:00.000Z");
    const graceBoundary = new Date(startTime.getTime() + 15 * 60_000);

    expect(canCheckInReservation(startTime, startTime)).toBe(true);
    expect(canCheckInReservation(startTime, graceBoundary)).toBe(true);
    expect(
      canCheckInReservation(startTime, new Date(graceBoundary.getTime() + 1)),
    ).toBe(false);
  });

  it("marks no-shows only after the grace period and checks the penalty threshold", () => {
    const startTime = new Date("2026-12-25T10:00:00.000Z");
    const graceBoundary = new Date(startTime.getTime() + 15 * 60_000);

    expect(isNoShowDue(startTime, graceBoundary)).toBe(false);
    expect(isNoShowDue(startTime, new Date(graceBoundary.getTime() + 1))).toBe(
      true,
    );
    expect(
      hasReachedNoShowPenaltyThreshold(
        [
          new Date("2026-12-01T10:00:00.000Z"),
          new Date("2026-12-24T10:00:00.000Z"),
        ],
        new Date("2026-12-25T10:00:00.000Z"),
      ),
    ).toBe(true);
  });

  it("shows a clear message when an action is rate limited", () => {
    expect(getReservationResultMessage("rate-limited")?.error).toMatch(
      /daha sonra tekrar deneyin/,
    );
  });
});
