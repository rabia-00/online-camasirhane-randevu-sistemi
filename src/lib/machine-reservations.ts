import {
  NotificationType,
  type MachineStatus,
  type Prisma,
} from "@prisma/client";

export async function cancelConfirmedMachineReservations(
  transaction: Prisma.TransactionClient,
  machineId: string,
  status: Extract<
    MachineStatus,
    "MAINTENANCE" | "OUT_OF_ORDER" | "OUT_OF_SERVICE"
  >,
) {
  await transaction.$queryRaw`
    SELECT "id" FROM "Reservation"
    WHERE "machineId" = ${machineId}
      AND "status" IN (
        'CONFIRMED'::"ReservationStatus",
        'REASSIGNED_FAULT'::"ReservationStatus",
        'SWAPPED'::"ReservationStatus"
      )
    ORDER BY "id"
    FOR UPDATE
  `;
  const reservations = await transaction.reservation.findMany({
    where: {
      machineId,
      status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
    },
    select: { id: true, userId: true },
  });
  if (reservations.length === 0) {
    return 0;
  }

  const reason = status === "MAINTENANCE" ? "bakımda" : "arızalı";
  const message = `Makine ${reason} olduğu için randevunuz iptal edildi. Uygun başka bir makine için yeni randevu oluşturabilirsiniz.`;
  const reservationIds = reservations.map(({ id }) => id);
  await transaction.reservation.updateMany({
    where: {
      id: { in: reservationIds },
      status: { in: ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"] },
    },
    data: { status: "CANCELLED", maintenanceNotice: message },
  });
  await transaction.notification.createMany({
    data: reservations.map(({ id: reservationId, userId }) => ({
      userId,
      reservationId,
      type: NotificationType.MAINTENANCE_CANCELLATION,
      eventKey: `${reservationId}:MAINTENANCE_CANCELLATION`,
      title: `Makine ${reason} — randevu iptal edildi`,
      message,
    })),
    skipDuplicates: true,
  });

  return reservations.length;
}
