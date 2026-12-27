const CANCELLATION_NOTICE_MILLISECONDS = 30 * 60_000;
export const MONTHLY_RESERVATION_QUOTA = 4;
export const CHECK_IN_GRACE_PERIOD_MILLISECONDS = 15 * 60_000;
export const NO_SHOW_LOOKBACK_MILLISECONDS = 30 * 24 * 60 * 60_000;
export const NO_SHOW_PENALTY_MILLISECONDS = 7 * 24 * 60 * 60_000;

export function canCancelReservation(startTime: Date, now: Date) {
  return (
    startTime.getTime() - now.getTime() >= CANCELLATION_NOTICE_MILLISECONDS
  );
}

export function canCheckInReservation(startTime: Date, now: Date) {
  return (
    now.getTime() >= startTime.getTime() &&
    now.getTime() <= startTime.getTime() + CHECK_IN_GRACE_PERIOD_MILLISECONDS
  );
}

export function isNoShowDue(startTime: Date, now: Date) {
  return (
    now.getTime() > startTime.getTime() + CHECK_IN_GRACE_PERIOD_MILLISECONDS
  );
}

export function hasReachedWeeklyQuota(
  reservationCount: number,
  weeklyQuota: number,
) {
  return reservationCount >= weeklyQuota;
}

export function hasReachedMonthlyReservationQuota(reservationCount: number) {
  return reservationCount >= MONTHLY_RESERVATION_QUOTA;
}

export function hasReachedNoShowPenaltyThreshold(
  noShowStartTimes: readonly Date[],
  now: Date,
) {
  const lookbackStart = now.getTime() - NO_SHOW_LOOKBACK_MILLISECONDS;
  const recentNoShows = noShowStartTimes.filter(
    (startTime) =>
      startTime.getTime() >= lookbackStart &&
      startTime.getTime() <= now.getTime(),
  );
  return recentNoShows.length >= 2;
}
