import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAdminAnalytics,
  createMachineAnalyticsCsv,
} from "@/lib/admin-analytics";

const weekStart = new Date("2026-12-20T21:00:00.000Z");
const weekEnd = new Date("2026-12-27T21:00:00.000Z");
const todayStart = new Date("2026-12-22T21:00:00.000Z");
const todayEnd = new Date("2026-12-23T21:00:00.000Z");

test("builds weekly and daily metrics from sample reservations", () => {
  const analytics = buildAdminAnalytics(
    [
      {
        status: "CONFIRMED",
        startTime: new Date("2026-12-21T04:00:00.000Z"),
        endTime: new Date("2026-12-21T05:00:00.000Z"),
      },
      {
        status: "COMPLETED",
        startTime: new Date("2026-12-23T06:00:00.000Z"),
        endTime: new Date("2026-12-23T07:00:00.000Z"),
      },
      {
        status: "CANCELLED",
        startTime: new Date("2026-12-23T07:00:00.000Z"),
        endTime: new Date("2026-12-23T08:00:00.000Z"),
      },
      {
        status: "NO_SHOW",
        startTime: new Date("2026-12-23T08:00:00.000Z"),
        endTime: new Date("2026-12-23T09:00:00.000Z"),
      },
      {
        status: "CONFIRMED",
        startTime: new Date("2026-12-20T20:00:00.000Z"),
        endTime: new Date("2026-12-20T21:00:00.000Z"),
      },
    ],
    [
      {
        id: "machine-1",
        code: "W-01",
        name: "Washer 1",
        workCount: 3,
        maintenanceCount: 2,
      },
      {
        id: "machine-2",
        code: "D-01",
        name: "Dryer 1",
        workCount: 1,
        maintenanceCount: 0,
      },
    ],
    {
      todayStart,
      todayEnd,
      weekStart,
      weekEnd,
      weekStartDate: "2026-12-21",
    },
  );

  assert.equal(analytics.todayReservationCount, 3);
  assert.equal(analytics.weekReservationCount, 4);
  assert.equal(analytics.cancellationPercent, 25);
  assert.equal(analytics.noShowPercent, 25);
  assert.equal(analytics.weeklyOccupancyPercent, 0.9);
  assert.equal(analytics.density[0][0], 1);
  assert.equal(analytics.density[2][2], 1);
  assert.deepEqual(
    analytics.machines.map(({ workCount }) => workCount),
    [3, 1],
  );
});

test("returns zero rates for empty weeks", () => {
  const analytics = buildAdminAnalytics([], [], {
    todayStart,
    todayEnd,
    weekStart,
    weekEnd,
    weekStartDate: "2026-12-21",
  });

  assert.equal(analytics.weeklyOccupancyPercent, 0);
  assert.equal(analytics.cancellationPercent, 0);
  assert.equal(analytics.noShowPercent, 0);
});

test("exports quoted CSV cells and neutralizes formula-leading machine names", () => {
  const csv = createMachineAnalyticsCsv([
    {
      id: "machine-1",
      code: "W-01",
      name: '=HYPERLINK("https://example.test","open")',
      workCount: 12,
      maintenanceCount: 3,
    },
  ]);

  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes(`"'=HYPERLINK(""https://example.test"",""open"")"`));
  assert.ok(csv.includes('"12","3"'));
});
