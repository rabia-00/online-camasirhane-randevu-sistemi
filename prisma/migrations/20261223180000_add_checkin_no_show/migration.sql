ALTER TYPE "ReservationStatus" ADD VALUE 'NO_SHOW';

ALTER TABLE "Reservation"
ADD COLUMN "checkInCode" VARCHAR(6);

CREATE UNIQUE INDEX "Reservation_checkInCode_key"
ON "Reservation"("checkInCode");

CREATE INDEX "Reservation_status_startTime_idx"
ON "Reservation"("status", "startTime");

DO $$
DECLARE
    reservation_record RECORD;
    candidate_code VARCHAR(6);
    attempts INTEGER;
BEGIN
    FOR reservation_record IN
        SELECT "id" FROM "Reservation" WHERE "checkInCode" IS NULL
    LOOP
        attempts := 0;
        LOOP
            attempts := attempts + 1;
            IF attempts > 1000000 THEN
                RAISE EXCEPTION 'Unable to allocate a unique reservation check-in code.';
            END IF;

            candidate_code := LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
            BEGIN
                UPDATE "Reservation"
                SET "checkInCode" = candidate_code
                WHERE "id" = reservation_record."id";
                EXIT;
            EXCEPTION WHEN unique_violation THEN
                NULL;
            END;
        END LOOP;
    END LOOP;
END $$;

ALTER TABLE "Reservation"
ALTER COLUMN "checkInCode" SET NOT NULL,
ADD COLUMN "checkedInAt" TIMESTAMP(3);
