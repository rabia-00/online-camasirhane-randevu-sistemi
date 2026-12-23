import { z } from "zod";

function isCalendarDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }

  const [, year, month, day] = match.map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export const reservationRequestSchema = z.object({
  machineId: z.string().trim().min(1, "Makine seçimi geçersiz."),
  date: z.string().refine(isCalendarDate, "Geçerli bir randevu tarihi seçin."),
  startTime: z
    .string()
    .refine(
      (value) =>
        Number.isFinite(Date.parse(value)) &&
        new Date(value).toISOString() === value,
      "Randevu saati geçersiz.",
    ),
});

export const checkInRequestSchema = z.object({
  reservationId: z.string().trim().min(1).max(64),
  confirmationCode: z.string().regex(/^\d{6}$/),
});

export type ReservationRequest = z.infer<typeof reservationRequestSchema>;
