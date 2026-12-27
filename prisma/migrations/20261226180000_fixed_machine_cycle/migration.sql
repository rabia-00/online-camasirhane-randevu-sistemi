UPDATE "Machine"
SET "durationMinutes" = 60
WHERE "durationMinutes" <> 60;

ALTER TABLE "Machine"
ALTER COLUMN "durationMinutes" SET DEFAULT 60;

ALTER TABLE "Machine"
ADD CONSTRAINT "Machine_durationMinutes_fixed_check"
CHECK ("durationMinutes" = 60);

UPDATE "Reservation"
SET "endTime" = "startTime" + INTERVAL '60 minutes'
WHERE "status" = 'CONFIRMED'::"ReservationStatus"
  AND "startTime" > (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
  AND "endTime" <> "startTime" + INTERVAL '60 minutes';

CREATE FUNCTION "enforce_machine_70_minute_reservation_block"()
RETURNS TRIGGER
LANGUAGE plpgsql
VOLATILE
AS $$
BEGIN
  IF NEW."status" = 'CONFIRMED'::"ReservationStatus" THEN
    NEW."endTime" := NEW."startTime" + INTERVAL '60 minutes';

    PERFORM "id"
    FROM "Machine"
    WHERE "id" = NEW."machineId"
    FOR UPDATE;

    IF EXISTS (
      SELECT 1
      FROM "Reservation" AS existing
      WHERE existing."machineId" = NEW."machineId"
        AND existing."status" = 'CONFIRMED'::"ReservationStatus"
        AND existing."id" IS DISTINCT FROM NEW."id"
        AND existing."startTime" < NEW."startTime" + INTERVAL '70 minutes'
        AND existing."startTime" + INTERVAL '70 minutes' > NEW."startTime"
    ) THEN
      RAISE EXCEPTION 'Reservation_machine_70_minute_slot_exclusion'
        USING ERRCODE = '23P01';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER "Reservation_machine_70_minute_slot_trigger"
BEFORE INSERT OR UPDATE OF "machineId", "startTime", "endTime", "status"
ON "Reservation"
FOR EACH ROW
EXECUTE FUNCTION "enforce_machine_70_minute_reservation_block"();
