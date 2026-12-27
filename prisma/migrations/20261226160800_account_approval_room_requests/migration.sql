CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "RoomChangeStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "User"
ADD COLUMN "status" "UserStatus" NOT NULL DEFAULT 'APPROVED';

ALTER TABLE "User"
ALTER COLUMN "status" SET DEFAULT 'PENDING';

CREATE INDEX "User_blockNumber_apartmentNumber_status_idx"
ON "User"("blockNumber", "apartmentNumber", "status");

CREATE TABLE "RoomChangeRequest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "oldBlock" TEXT NOT NULL,
    "oldRoom" TEXT NOT NULL,
    "newBlock" TEXT NOT NULL,
    "newRoom" TEXT NOT NULL,
    "status" "RoomChangeStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoomChangeRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "RoomChangeRequest_status_createdAt_idx"
ON "RoomChangeRequest"("status", "createdAt");
CREATE INDEX "RoomChangeRequest_userId_status_idx"
ON "RoomChangeRequest"("userId", "status");

ALTER TABLE "RoomChangeRequest"
ADD CONSTRAINT "RoomChangeRequest_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
