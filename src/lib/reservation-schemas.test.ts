import assert from "node:assert/strict";
import test from "node:test";

import {
  checkInRequestSchema,
  reservationRequestSchema,
} from "@/lib/reservation-schemas";

test("accepts a calendar date and canonical UTC slot", () => {
  const result = reservationRequestSchema.safeParse({
    machineId: "machine-1",
    date: "2027-01-04",
    startTime: "2027-01-04T07:00:00.000Z",
  });

  assert.equal(result.success, true);
});

test("rejects malformed, impossible, and non-canonical reservation input", () => {
  for (const date of ["2027-1-04", "2027-02-30", "not-a-date"]) {
    const result = reservationRequestSchema.safeParse({
      machineId: "machine-1",
      date,
      startTime: "2027-01-04T07:00:00.000Z",
    });
    assert.equal(result.success, false);
  }

  const invalidTime = reservationRequestSchema.safeParse({
    machineId: "machine-1",
    date: "2027-01-04",
    startTime: "2027-01-04T07:00:00+00:00",
  });
  assert.equal(invalidTime.success, false);

  const missingMachine = reservationRequestSchema.safeParse({
    machineId: "",
    date: "2027-01-04",
    startTime: "2027-01-04T07:00:00.000Z",
  });
  assert.equal(missingMachine.success, false);
});

test("accepts only six-digit check-in codes and valid reservation IDs", () => {
  assert.equal(
    checkInRequestSchema.safeParse({
      reservationId: "reservation-1",
      confirmationCode: "004201",
    }).success,
    true,
  );
  for (const confirmationCode of ["12345", "1234567", "12a456"]) {
    assert.equal(
      checkInRequestSchema.safeParse({
        reservationId: "reservation-1",
        confirmationCode,
      }).success,
      false,
    );
  }
});
