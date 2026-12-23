import { MachineType, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export const LAUNDRY_SCHEDULE = {
  opensAtMinutes: 7 * 60,
  closesAtMinutes: 23 * 60,
  slotIntervalMinutes: 15,
  bufferMinutes: 15,
  timeZone: "Europe/Istanbul",
} as const;

export type SlotStatus = "AVAILABLE" | "OCCUPIED" | "PAST";

export type AvailabilitySlot = {
  startTime: Date;
  endTime: Date;
  status: SlotStatus;
  disabled: boolean;
};

export function findNextAvailableSlot<
  T extends { code: string; slots: AvailabilitySlot[] },
>(machines: readonly T[], availableAfter: Date) {
  const candidates = machines.flatMap((machine) =>
    machine.slots
      .filter(
        (slot) =>
          !slot.disabled &&
          slot.startTime.getTime() >= availableAfter.getTime(),
      )
      .map((slot) => ({ machine, slot })),
  );
  candidates.sort(
    (first, second) =>
      first.slot.startTime.getTime() - second.slot.startTime.getTime() ||
      first.machine.code.localeCompare(second.machine.code),
  );
  return candidates[0];
}

type ReservationInterval = {
  startTime: Date;
  endTime: Date;
};

type MachineAvailabilityInput = {
  date: string;
  durationMinutes: number;
  reservations: ReservationInterval[];
  now?: Date;
  bufferMinutes?: number;
  slotIntervalMinutes?: number;
};

type AvailabilityRow = {
  machineId: string;
  code: string;
  name: string;
  type: MachineType;
  capacityKg: number;
  durationMinutes: number;
  reservationStart: Date | null;
  reservationEnd: Date | null;
};

function parseDate(date: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    throw new Error("Tarih YYYY-MM-DD biçiminde olmalıdır.");
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const normalized = new Date(Date.UTC(year, month - 1, day));

  if (
    normalized.getUTCFullYear() !== year ||
    normalized.getUTCMonth() !== month - 1 ||
    normalized.getUTCDate() !== day
  ) {
    throw new Error("Geçerli bir tarih seçin.");
  }

  return { year, month, day };
}

function localTimeToUtc(
  date: string,
  minutesAfterMidnight: number,
  timeZone: string,
) {
  const { year, month, day } = parseDate(date);
  const targetUtc = Date.UTC(
    year,
    month - 1,
    day,
    Math.floor(minutesAfterMidnight / 60),
    minutesAfterMidnight % 60,
  );
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  let guess = targetUtc;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = formatter.formatToParts(new Date(guess));
    const values = Object.fromEntries(
      parts.map((part) => [part.type, Number(part.value)]),
    );
    const representedUtc = Date.UTC(
      values.year,
      values.month - 1,
      values.day,
      values.hour,
      values.minute,
      values.second,
    );
    const nextGuess = targetUtc - (representedUtc - guess);
    if (nextGuess === guess) {
      break;
    }
    guess = nextGuess;
  }

  return new Date(guess);
}

export function getAvailabilityDayBounds(
  date: string,
  timeZone = LAUNDRY_SCHEDULE.timeZone,
) {
  return {
    start: localTimeToUtc(date, 0, timeZone),
    end: localTimeToUtc(date, 24 * 60, timeZone),
  };
}

export function getAvailabilityTimeBounds(
  date: string,
  timeZone = LAUNDRY_SCHEDULE.timeZone,
) {
  return {
    start: localTimeToUtc(date, LAUNDRY_SCHEDULE.opensAtMinutes, timeZone),
    end: localTimeToUtc(date, LAUNDRY_SCHEDULE.closesAtMinutes, timeZone),
  };
}

export function getAvailabilityWeekBounds(
  date: string,
  timeZone = LAUNDRY_SCHEDULE.timeZone,
) {
  const { year, month, day } = parseDate(date);
  const selectedDay = new Date(Date.UTC(year, month - 1, day));
  const daysSinceMonday = (selectedDay.getUTCDay() + 6) % 7;
  const monday = new Date(Date.UTC(year, month - 1, day - daysSinceMonday));
  const followingMonday = new Date(monday.getTime() + 7 * 24 * 60 * 60_000);
  const startDate = monday.toISOString().slice(0, 10);
  const endDate = followingMonday.toISOString().slice(0, 10);

  return {
    start: localTimeToUtc(startDate, 0, timeZone),
    end: localTimeToUtc(endDate, 0, timeZone),
  };
}

export function calculateMachineAvailability({
  date,
  durationMinutes,
  reservations,
  now = new Date(),
  bufferMinutes = LAUNDRY_SCHEDULE.bufferMinutes,
  slotIntervalMinutes = LAUNDRY_SCHEDULE.slotIntervalMinutes,
}: MachineAvailabilityInput): AvailabilitySlot[] {
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw new Error("Program süresi pozitif bir tam sayı olmalıdır.");
  }
  if (!Number.isInteger(bufferMinutes) || bufferMinutes < 0) {
    throw new Error("Tampon süresi negatif olmayan bir tam sayı olmalıdır.");
  }
  if (!Number.isInteger(slotIntervalMinutes) || slotIntervalMinutes <= 0) {
    throw new Error("Slot aralığı pozitif bir tam sayı olmalıdır.");
  }

  const openingTime = localTimeToUtc(
    date,
    LAUNDRY_SCHEDULE.opensAtMinutes,
    LAUNDRY_SCHEDULE.timeZone,
  );
  const closingTime = localTimeToUtc(
    date,
    LAUNDRY_SCHEDULE.closesAtMinutes,
    LAUNDRY_SCHEDULE.timeZone,
  );
  const slots: AvailabilitySlot[] = [];

  for (
    let startTime = openingTime;
    startTime.getTime() + durationMinutes * 60_000 <= closingTime.getTime();
    startTime = new Date(startTime.getTime() + slotIntervalMinutes * 60_000)
  ) {
    const endTime = new Date(startTime.getTime() + durationMinutes * 60_000);
    const isPast = startTime.getTime() <= now.getTime();
    const isOccupied = reservations.some(
      (reservation) =>
        reservation.startTime.getTime() <
          endTime.getTime() + bufferMinutes * 60_000 &&
        reservation.endTime.getTime() + bufferMinutes * 60_000 >
          startTime.getTime(),
    );
    const status: SlotStatus = isPast
      ? "PAST"
      : isOccupied
        ? "OCCUPIED"
        : "AVAILABLE";

    slots.push({
      startTime,
      endTime,
      status,
      disabled: status !== "AVAILABLE",
    });
  }

  return slots;
}

export async function getDailyAvailability(
  date: string,
  machineType: MachineType,
  now = new Date(),
) {
  const { start, end } = getAvailabilityDayBounds(date);
  const rows = await prisma.$queryRaw<AvailabilityRow[]>(Prisma.sql`
    SELECT
      m."id" AS "machineId",
      m."code",
      m."name",
      m."type",
      m."capacityKg",
      m."durationMinutes",
      r."startTime" AS "reservationStart",
      r."endTime" AS "reservationEnd"
    FROM "Machine" AS m
    LEFT JOIN "Reservation" AS r
      ON r."machineId" = m."id"
      AND r."status" NOT IN (
        'CANCELLED'::"ReservationStatus",
        'NO_SHOW'::"ReservationStatus"
      )
      AND r."startTime" < ${end}
      AND r."endTime" > ${start}
    WHERE m."type" = ${machineType}::"MachineType"
      AND m."status" = 'ACTIVE'::"MachineStatus"
    ORDER BY m."code" ASC, r."startTime" ASC
  `);

  const machines = new Map<
    string,
    {
      id: string;
      code: string;
      name: string;
      type: MachineType;
      capacityKg: number;
      durationMinutes: number;
      reservations: ReservationInterval[];
    }
  >();

  for (const row of rows) {
    let machine = machines.get(row.machineId);
    if (!machine) {
      machine = {
        id: row.machineId,
        code: row.code,
        name: row.name,
        type: row.type,
        capacityKg: row.capacityKg,
        durationMinutes: row.durationMinutes,
        reservations: [],
      };
      machines.set(row.machineId, machine);
    }

    if (row.reservationStart && row.reservationEnd) {
      machine.reservations.push({
        startTime: row.reservationStart,
        endTime: row.reservationEnd,
      });
    }
  }

  return {
    date,
    machineType,
    machines: Array.from(machines.values()).map((machine) => ({
      ...machine,
      slots: calculateMachineAvailability({
        date,
        durationMinutes: machine.durationMinutes,
        reservations: machine.reservations,
        now,
      }),
    })),
  };
}
