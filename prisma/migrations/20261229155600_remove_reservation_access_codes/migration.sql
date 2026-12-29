DROP INDEX IF EXISTS "Reservation_checkInCode_key";
DROP INDEX IF EXISTS "Reservation_verificationCode_key";

ALTER TABLE "Reservation"
DROP COLUMN IF EXISTS "checkInCode",
DROP COLUMN IF EXISTS "verificationCode";
