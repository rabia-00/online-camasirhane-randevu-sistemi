ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'GUEST';
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'UNAUTHORIZED';
ALTER TYPE "MachineStatus" ADD VALUE IF NOT EXISTS 'OUT_OF_SERVICE';
ALTER TYPE "ReservationStatus" ADD VALUE IF NOT EXISTS 'REASSIGNED_FAULT';
ALTER TYPE "ReservationStatus" ADD VALUE IF NOT EXISTS 'SWAPPED';
ALTER TYPE "ReservationStatus" ADD VALUE IF NOT EXISTS 'CANCELLED_FAULT';
CREATE TYPE "FaultReportStatus" AS ENUM ('PENDING', 'RESOLVED', 'CANCELLED');
CREATE TYPE "SwapRequestStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'EXPIRED');

ALTER TABLE "User" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Reservation" ADD COLUMN "verificationCode" TEXT;
ALTER TABLE "Reservation" ADD COLUMN "swapCount" INTEGER NOT NULL DEFAULT 0;
UPDATE "Reservation"
SET "verificationCode" = 'KYK-CH-' || upper(substr(md5(random()::text || "id" || clock_timestamp()::text), 1, 6));
ALTER TABLE "Reservation" ALTER COLUMN "verificationCode" SET NOT NULL;
CREATE UNIQUE INDEX "Reservation_verificationCode_key" ON "Reservation"("verificationCode");

CREATE TABLE "MachineFaultReport" (
  "id" TEXT NOT NULL,
  "reservationId" TEXT NOT NULL,
  "machineId" TEXT NOT NULL,
  "reportedById" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "note" TEXT,
  "status" "FaultReportStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" TIMESTAMP(3),
  CONSTRAINT "MachineFaultReport_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MachineFaultReport_reservationId_key" ON "MachineFaultReport"("reservationId");
CREATE INDEX "MachineFaultReport_machineId_status_idx" ON "MachineFaultReport"("machineId", "status");
CREATE INDEX "MachineFaultReport_reportedById_createdAt_idx" ON "MachineFaultReport"("reportedById", "createdAt");
ALTER TABLE "MachineFaultReport" ADD CONSTRAINT "MachineFaultReport_machineId_fkey"
  FOREIGN KEY ("machineId") REFERENCES "Machine"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MachineFaultReport" ADD CONSTRAINT "MachineFaultReport_reportedById_fkey"
  FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MachineFaultReport" ADD CONSTRAINT "MachineFaultReport_reservationId_fkey"
  FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SwapRequest" (
  "id" TEXT NOT NULL,
  "reservationId" TEXT NOT NULL,
  "targetReservationId" TEXT NOT NULL,
  "requestedById" TEXT NOT NULL,
  "status" "SwapRequestStatus" NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SwapRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SwapRequest_targetReservationId_status_expiresAt_idx" ON "SwapRequest"("targetReservationId", "status", "expiresAt");
CREATE INDEX "SwapRequest_requestedById_status_idx" ON "SwapRequest"("requestedById", "status");
ALTER TABLE "SwapRequest" ADD CONSTRAINT "SwapRequest_reservationId_fkey"
  FOREIGN KEY ("reservationId") REFERENCES "Reservation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SwapRequest" ADD CONSTRAINT "SwapRequest_targetReservationId_fkey"
  FOREIGN KEY ("targetReservationId") REFERENCES "Reservation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SwapRequest" ADD CONSTRAINT "SwapRequest_requestedById_fkey"
  FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "SwapLog" (
  "id" TEXT NOT NULL,
  "reservationId" TEXT NOT NULL,
  "targetReservationId" TEXT NOT NULL,
  "acceptedById" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SwapLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SwapLog_reservationId_createdAt_idx" ON "SwapLog"("reservationId", "createdAt");
CREATE INDEX "SwapLog_targetReservationId_createdAt_idx" ON "SwapLog"("targetReservationId", "createdAt");

CREATE TABLE "AuditLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "email" TEXT,
  "action" TEXT NOT NULL,
  "result" TEXT NOT NULL,
  "ipAddress" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");
CREATE INDEX "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
