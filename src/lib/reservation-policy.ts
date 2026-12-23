const CANCELLATION_NOTICE_MILLISECONDS = 30 * 60_000;

export function canCancelReservation(startTime: Date, now: Date) {
  return (
    startTime.getTime() - now.getTime() >= CANCELLATION_NOTICE_MILLISECONDS
  );
}
