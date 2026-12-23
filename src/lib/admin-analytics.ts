import { unstable_cache, revalidateTag } from "next/cache";

import {
  getAvailabilityDayBounds,
  getAvailabilityTimeBounds,
  getAvailabilityWeekBounds,
  LAUNDRY_SCHEDULE,
} from "@/lib/availability";
import { prisma } from "@/lib/prisma";

const TIME_ZONE = LAUNDRY_SCHEDULE.timeZone;
const ACTIVE_RESERVATION_STATUSES = new Set(["CONFIRMED", "COMPLETED"]);
const WEEKDAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const WEEKDAY_INDEX: Record<string, number> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};
const WEEKDAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  weekday: "short",
});
const HOUR_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

export type AnalyticsReservation = {
  status: string;
  startTime: Date;
  endTime: Date;
};

export type AnalyticsMachine = {
  id: string;
  code: string;
  name: string;
  workCount: number;
  maintenanceCount: number;
};

export type AdminAnalytics = {
  todayReservationCount: number;
  weekReservationCount: number;
  weeklyOccupancyPercent: number;
  cancellationPercent: number;
  noShowPercent: number;
  density: number[][];
  machines: AnalyticsMachine[];
};

type AnalyticsPeriod = {
  todayStart: Date;
  todayEnd: Date;
  weekStart: Date;
  weekEnd: Date;
  weekStartDate: string;
};

function localDateString(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

function mondayDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  const selectedDate = new Date(Date.UTC(year, month - 1, day));
  const daysSinceMonday = (selectedDate.getUTCDay() + 6) % 7;
  selectedDate.setUTCDate(selectedDate.getUTCDate() - daysSinceMonday);
  return selectedDate.toISOString().slice(0, 10);
}

function roundPercent(value: number) {
  return Math.round(value * 10) / 10;
}

export function buildAdminAnalytics(
  reservations: AnalyticsReservation[],
  machines: AnalyticsMachine[],
  period: AnalyticsPeriod,
): AdminAnalytics {
  const weeklyReservations = reservations.filter(
    ({ startTime }) =>
      startTime >= period.weekStart && startTime < period.weekEnd,
  );
  const todayReservations = weeklyReservations.filter(
    ({ startTime }) =>
      startTime >= period.todayStart && startTime < period.todayEnd,
  );
  const cancelledCount = weeklyReservations.filter(
    ({ status }) => status === "CANCELLED",
  ).length;
  const noShowCount = weeklyReservations.filter(
    ({ status }) => status === "NO_SHOW",
  ).length;

  const density = Array.from({ length: 7 }, () => Array<number>(16).fill(0));
  for (const reservation of weeklyReservations) {
    if (!ACTIVE_RESERVATION_STATUSES.has(reservation.status)) {
      continue;
    }

    const weekday =
      WEEKDAY_INDEX[WEEKDAY_FORMATTER.format(reservation.startTime)];
    const hour = Number(HOUR_FORMATTER.format(reservation.startTime));
    if (weekday !== undefined && hour >= 7 && hour < 23) {
      density[weekday][hour - 7] += 1;
    }
  }

  let occupiedMilliseconds = 0;
  for (let day = 0; day < 7; day += 1) {
    const [year, month, date] = period.weekStartDate.split("-").map(Number);
    const localDate = new Date(Date.UTC(year, month - 1, date + day))
      .toISOString()
      .slice(0, 10);
    const { start: openingHour, end: closingHour } =
      getAvailabilityTimeBounds(localDate);

    for (const reservation of weeklyReservations) {
      if (!ACTIVE_RESERVATION_STATUSES.has(reservation.status)) {
        continue;
      }
      const overlapStart = Math.max(
        reservation.startTime.getTime(),
        openingHour.getTime(),
      );
      const overlapEnd = Math.min(
        reservation.endTime.getTime(),
        closingHour.getTime(),
      );
      occupiedMilliseconds += Math.max(0, overlapEnd - overlapStart);
    }
  }

  const scheduledCapacityMilliseconds = machines.length * 7 * 16 * 60 * 60_000;
  const denominator = weeklyReservations.length;

  return {
    todayReservationCount: todayReservations.length,
    weekReservationCount: weeklyReservations.length,
    weeklyOccupancyPercent:
      scheduledCapacityMilliseconds === 0
        ? 0
        : roundPercent(
            (occupiedMilliseconds / scheduledCapacityMilliseconds) * 100,
          ),
    cancellationPercent:
      denominator === 0
        ? 0
        : roundPercent((cancelledCount / denominator) * 100),
    noShowPercent:
      denominator === 0 ? 0 : roundPercent((noShowCount / denominator) * 100),
    density,
    machines,
  };
}

const getCachedAdminDashboardData = unstable_cache(
  async (
    weekStartDate: string,
    todayStartIso: string,
    todayEndIso: string,
    weekStartIso: string,
    weekEndIso: string,
  ) => {
    const [reservations, machines, reports] = await Promise.all([
      prisma.reservation.findMany({
        where: {
          startTime: { gte: new Date(weekStartIso), lt: new Date(weekEndIso) },
        },
        select: { status: true, startTime: true, endTime: true },
      }),
      prisma.machine.findMany({
        orderBy: [{ type: "asc" }, { code: "asc" }, { id: "asc" }],
        select: {
          id: true,
          code: true,
          name: true,
          type: true,
          capacityKg: true,
          durationMinutes: true,
          status: true,
          _count: {
            select: {
              reservations: {
                where: { status: "COMPLETED" },
              },
              maintenanceReports: true,
            },
          },
        },
      }),
      prisma.maintenanceReport.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        take: 100,
        select: {
          id: true,
          category: true,
          severity: true,
          description: true,
          status: true,
          createdAt: true,
          machine: { select: { name: true, code: true, status: true } },
          reportedBy: {
            select: {
              fullName: true,
              blockNumber: true,
              apartmentNumber: true,
            },
          },
        },
      }),
    ]);

    return {
      analytics: buildAdminAnalytics(
        reservations,
        machines.map((machine) => ({
          id: machine.id,
          code: machine.code,
          name: machine.name,
          workCount: machine._count.reservations,
          maintenanceCount: machine._count.maintenanceReports,
        })),
        {
          todayStart: new Date(todayStartIso),
          todayEnd: new Date(todayEndIso),
          weekStart: new Date(weekStartIso),
          weekEnd: new Date(weekEndIso),
          weekStartDate,
        },
      ),
      machines: machines.map((machine) => ({
        id: machine.id,
        code: machine.code,
        name: machine.name,
        type: machine.type,
        capacityKg: machine.capacityKg,
        durationMinutes: machine.durationMinutes,
        status: machine.status,
      })),
      reports,
    };
  },
  ["admin-analytics"],
  { revalidate: 300, tags: ["admin-analytics", "admin-dashboard"] },
);

export async function getAdminDashboardData(now = new Date()) {
  const todayDate = localDateString(now);
  const weekStartDate = mondayDate(todayDate);
  const { start: todayStart, end: todayEnd } =
    getAvailabilityDayBounds(todayDate);
  const { start: weekStart, end: weekEnd } =
    getAvailabilityWeekBounds(todayDate);

  return getCachedAdminDashboardData(
    weekStartDate,
    todayStart.toISOString(),
    todayEnd.toISOString(),
    weekStart.toISOString(),
    weekEnd.toISOString(),
  );
}

export async function getAdminAnalytics(now = new Date()) {
  return (await getAdminDashboardData(now)).analytics;
}

export function invalidateAdminDashboardData() {
  revalidateTag("admin-analytics");
  revalidateTag("admin-dashboard");
}

function escapeCsvCell(value: string | number) {
  let text = String(value);
  if (/^[\s]*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

export function createMachineAnalyticsCsv(machines: AnalyticsMachine[]) {
  const rows = [
    ["Makine kodu", "Makine adı", "Toplam çalışma", "Arıza bildirimi"],
    ...machines.map(({ code, name, workCount, maintenanceCount }) => [
      code,
      name,
      workCount,
      maintenanceCount,
    ]),
  ];
  return `\uFEFF${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}

export const ANALYTICS_WEEKDAY_LABELS = WEEKDAYS;
