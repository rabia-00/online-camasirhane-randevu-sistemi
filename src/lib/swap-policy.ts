const NOTICE_MILLISECONDS = 30 * 60_000;
const REQUEST_LIFETIME_MILLISECONDS = 15 * 60_000;

export function isSameLaundryDate(first: Date, second: Date) {
  const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return dateFormatter.format(first) === dateFormatter.format(second);
}

export function canSwapPair({
  firstStart,
  secondStart,
  firstSwapCount,
  secondSwapCount,
  firstType,
  secondType,
  now,
}: {
  firstStart: Date;
  secondStart: Date;
  firstSwapCount: number;
  secondSwapCount: number;
  firstType: "WASHER" | "DRYER";
  secondType: "WASHER" | "DRYER";
  now: Date;
}) {
  return (
    firstSwapCount < 1 &&
    secondSwapCount < 1 &&
    firstType === secondType &&
    isSameLaundryDate(firstStart, secondStart) &&
    firstStart.getTime() - now.getTime() >= NOTICE_MILLISECONDS &&
    secondStart.getTime() - now.getTime() >= NOTICE_MILLISECONDS
  );
}

export function getSwapRequestExpiry(
  now: Date,
  firstStart: Date,
  secondStart: Date,
) {
  return new Date(
    Math.min(
      now.getTime() + REQUEST_LIFETIME_MILLISECONDS,
      firstStart.getTime() - NOTICE_MILLISECONDS,
      secondStart.getTime() - NOTICE_MILLISECONDS,
    ),
  );
}
