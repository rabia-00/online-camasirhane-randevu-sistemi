CREATE TYPE "MaintenanceCategory" AS ENUM (
    'UNSPECIFIED',
    'WATER_NOT_FILLING',
    'NOT_SPINNING',
    'DOOR_LOCK_FAILURE',
    'NOT_DRYING'
);

CREATE TYPE "MaintenanceSeverity" AS ENUM ('NON_CRITICAL', 'CRITICAL');

ALTER TABLE "MaintenanceReport"
ADD COLUMN "category" "MaintenanceCategory" NOT NULL DEFAULT 'UNSPECIFIED',
ADD COLUMN "severity" "MaintenanceSeverity" NOT NULL DEFAULT 'NON_CRITICAL';

ALTER TABLE "Reservation"
ADD COLUMN "maintenanceNotice" TEXT;
