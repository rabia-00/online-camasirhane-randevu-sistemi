import type { Prisma } from "@prisma/client";

export const MAX_USERS_PER_ROOM = 5;

export async function lockRoomCapacity(
  transaction: Prisma.TransactionClient,
  blockNumber: string,
  apartmentNumber: string,
) {
  const lockKey = `room-capacity:${blockNumber.trim().toLowerCase()}:${apartmentNumber.trim().toLowerCase()}`;
  await transaction.$executeRaw`
    SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))
  `;
}

export async function countApprovedRoomUsers(
  transaction: Prisma.TransactionClient,
  blockNumber: string,
  apartmentNumber: string,
  excludeUserId?: string,
) {
  return transaction.user.count({
    where: {
      status: "APPROVED",
      isActive: true,
      blockNumber: { equals: blockNumber.trim(), mode: "insensitive" },
      apartmentNumber: {
        equals: apartmentNumber.trim(),
        mode: "insensitive",
      },
      ...(excludeUserId ? { id: { not: excludeUserId } } : {}),
    },
  });
}
