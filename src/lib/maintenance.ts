import { LAUNDRY_SCHEDULE } from "@/lib/availability";
import type { MaintenanceReportRequest } from "@/lib/maintenance-schemas";
import { prisma } from "@/lib/prisma";
import { NotificationType } from "@prisma/client";

export type CreateMaintenanceReportResult =
  | {
      success: true;
      reportId: string;
      relocatedReservations: number;
      cancelledReservations: number;
    }
  | { success: false; reason: "MACHINE_NOT_AVAILABLE" };

export type UpdateMaintenanceReportResult =
  | { success: true; machineReactivated: boolean }
  | { success: false; reason: "REPORT_NOT_FOUND" | "REPORT_ALREADY_RESOLVED" };

const BUFFER_MILLISECONDS = LAUNDRY_SCHEDULE.bufferMinutes * 60_000;

function intervalsOverlap(
  firstStart: Date,
  firstEnd: Date,
  secondStart: Date,
  secondEnd: Date,
) {
  return (
    firstStart.getTime() < secondEnd.getTime() + BUFFER_MILLISECONDS &&
    firstEnd.getTime() + BUFFER_MILLISECONDS > secondStart.getTime()
  );
}

export async function createMaintenanceReport(
  reportedById: string,
  request: MaintenanceReportRequest,
  now = new Date(),
): Promise<CreateMaintenanceReportResult> {
  return prisma.$transaction(async (transaction) => {
    const machineSnapshot = await transaction.machine.findUnique({
      where: { id: request.machineId },
      select: { id: true, type: true },
    });
    if (!machineSnapshot) {
      return { success: false, reason: "MACHINE_NOT_AVAILABLE" };
    }

    await transaction.$queryRaw`
      SELECT "id" FROM "Machine"
      WHERE "type" = ${machineSnapshot.type}::"MachineType"
        AND ("status" = 'ACTIVE'::"MachineStatus" OR "id" = ${request.machineId})
      ORDER BY "id"
      FOR UPDATE
    `;
    const machine = await transaction.machine.findUnique({
      where: { id: request.machineId },
      select: { id: true, type: true, status: true },
    });
    if (!machine || machine.status !== "ACTIVE") {
      return { success: false, reason: "MACHINE_NOT_AVAILABLE" };
    }

    const report = await transaction.maintenanceReport.create({
      data: {
        machineId: machine.id,
        reportedById,
        category: request.category,
        severity: request.severity,
        description: request.description,
      },
      select: { id: true },
    });

    if (request.severity !== "CRITICAL") {
      return {
        success: true,
        reportId: report.id,
        relocatedReservations: 0,
        cancelledReservations: 0,
      };
    }

    await transaction.machine.update({
      where: { id: machine.id },
      data: { status: "OUT_OF_ORDER" },
    });

    await transaction.$queryRaw`
      SELECT "id" FROM "Reservation"
      WHERE "machineId" = ${machine.id}
        AND "status" = 'CONFIRMED'::"ReservationStatus"
        AND "startTime" > ${now}
      ORDER BY "id"
      FOR UPDATE
    `;
    const affectedReservations = await transaction.reservation.findMany({
      where: {
        machineId: machine.id,
        status: "CONFIRMED",
        startTime: { gt: now },
      },
      select: {
        id: true,
        userId: true,
        startTime: true,
        endTime: true,
      },
      orderBy: [{ startTime: "asc" }, { id: "asc" }],
    });

    if (affectedReservations.length === 0) {
      return {
        success: true,
        reportId: report.id,
        relocatedReservations: 0,
        cancelledReservations: 0,
      };
    }

    const alternatives = await transaction.machine.findMany({
      where: {
        type: machine.type,
        status: "ACTIVE",
        id: { not: machine.id },
      },
      select: { id: true, name: true, code: true },
      orderBy: [{ code: "asc" }, { id: "asc" }],
    });
    const alternativeIds = alternatives.map(({ id }) => id);
    let earliestStart = affectedReservations[0].startTime;
    let latestEnd = affectedReservations[0].endTime;
    for (const reservation of affectedReservations) {
      if (reservation.startTime < earliestStart) {
        earliestStart = reservation.startTime;
      }
      if (reservation.endTime > latestEnd) {
        latestEnd = reservation.endTime;
      }
    }

    const alternativeReservations =
      alternativeIds.length === 0
        ? []
        : await transaction.reservation.findMany({
            where: {
              machineId: { in: alternativeIds },
              status: "CONFIRMED",
              startTime: {
                lt: new Date(latestEnd.getTime() + BUFFER_MILLISECONDS),
              },
              endTime: {
                gt: new Date(earliestStart.getTime() - BUFFER_MILLISECONDS),
              },
            },
            select: { machineId: true, startTime: true, endTime: true },
          });
    const occupiedByMachine = new Map(
      alternatives.map((alternative) => [
        alternative.id,
        [] as { startTime: Date; endTime: Date }[],
      ]),
    );
    for (const reservation of alternativeReservations) {
      occupiedByMachine.get(reservation.machineId)?.push({
        startTime: reservation.startTime,
        endTime: reservation.endTime,
      });
    }
    let relocatedReservations = 0;
    let cancelledReservations = 0;
    const cancellationNotifications: {
      userId: string;
      reservationId: string;
      type: NotificationType;
      eventKey: string;
      title: string;
      message: string;
    }[] = [];

    for (const reservation of affectedReservations) {
      const alternative = alternatives.find(
        (candidate) =>
          !(occupiedByMachine.get(candidate.id) ?? []).some((occupied) =>
            intervalsOverlap(
              reservation.startTime,
              reservation.endTime,
              occupied.startTime,
              occupied.endTime,
            ),
          ),
      );

      if (!alternative) {
        await transaction.reservation.update({
          where: { id: reservation.id },
          data: {
            status: "CANCELLED",
            maintenanceNotice:
              "Makine arızası nedeniyle randevunuz iptal edildi. Uygun başka bir makine için yeni randevu oluşturabilirsiniz.",
          },
        });
        cancellationNotifications.push({
          userId: reservation.userId,
          reservationId: reservation.id,
          type: NotificationType.MAINTENANCE_CANCELLATION,
          eventKey: `${reservation.id}:MAINTENANCE_CANCELLATION`,
          title: "Arıza nedeniyle randevu iptal edildi",
          message:
            "Makine arızası nedeniyle randevunuz iptal edildi. Uygun başka bir makine için yeni randevu oluşturabilirsiniz.",
        });
        cancelledReservations += 1;
        continue;
      }

      await transaction.reservation.update({
        where: { id: reservation.id },
        data: {
          machineId: alternative.id,
          maintenanceNotice: `Makine arızası nedeniyle randevunuz ${alternative.name} (${alternative.code}) makinesine aktarıldı.`,
        },
      });
      occupiedByMachine.get(alternative.id)?.push({
        startTime: reservation.startTime,
        endTime: reservation.endTime,
      });
      relocatedReservations += 1;
    }

    if (cancellationNotifications.length > 0) {
      await transaction.notification.createMany({
        data: cancellationNotifications,
        skipDuplicates: true,
      });
    }

    return {
      success: true,
      reportId: report.id,
      relocatedReservations,
      cancelledReservations,
    };
  });
}

export async function updateMaintenanceReportStatus(
  reportId: string,
  status: "IN_PROGRESS" | "RESOLVED",
): Promise<UpdateMaintenanceReportResult> {
  return prisma.$transaction(async (transaction) => {
    const initialReport = await transaction.maintenanceReport.findUnique({
      where: { id: reportId },
      select: { id: true, machineId: true },
    });
    if (!initialReport) {
      return { success: false, reason: "REPORT_NOT_FOUND" };
    }

    await transaction.$queryRaw`
      SELECT "id" FROM "Machine" WHERE "id" = ${initialReport.machineId} FOR UPDATE
    `;
    await transaction.$queryRaw`
      SELECT "id" FROM "MaintenanceReport" WHERE "id" = ${reportId} FOR UPDATE
    `;
    const report = await transaction.maintenanceReport.findUnique({
      where: { id: reportId },
      select: { id: true, machineId: true, status: true },
    });
    if (!report) {
      return { success: false, reason: "REPORT_NOT_FOUND" };
    }
    if (report.status === "RESOLVED") {
      return { success: false, reason: "REPORT_ALREADY_RESOLVED" };
    }

    await transaction.maintenanceReport.update({
      where: { id: report.id },
      data: { status },
    });

    if (status !== "RESOLVED") {
      return { success: true, machineReactivated: false };
    }

    const unresolvedReports = await transaction.maintenanceReport.count({
      where: {
        machineId: report.machineId,
        id: { not: report.id },
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    });
    if (unresolvedReports > 0) {
      return { success: true, machineReactivated: false };
    }

    await transaction.machine.update({
      where: { id: report.machineId },
      data: { status: "ACTIVE" },
    });
    return { success: true, machineReactivated: true };
  });
}
