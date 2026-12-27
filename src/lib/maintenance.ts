import type { MaintenanceReportRequest } from "@/lib/maintenance-schemas";
import { cancelConfirmedMachineReservations } from "@/lib/machine-reservations";
import { prisma } from "@/lib/prisma";

export type CreateMaintenanceReportResult =
  | {
      success: true;
      reportId: string;
      cancelledReservations: number;
    }
  | { success: false; reason: "MACHINE_NOT_AVAILABLE" };

export type UpdateMaintenanceReportResult =
  | { success: true; machineReactivated: boolean }
  | { success: false; reason: "REPORT_NOT_FOUND" | "REPORT_ALREADY_RESOLVED" };

export async function createMaintenanceReport(
  reportedById: string,
  request: MaintenanceReportRequest,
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
        cancelledReservations: 0,
      };
    }

    await transaction.machine.update({
      where: { id: machine.id },
      data: { status: "OUT_OF_ORDER" },
    });

    const cancelledReservations = await cancelConfirmedMachineReservations(
      transaction,
      machine.id,
      "OUT_OF_ORDER",
    );

    return {
      success: true,
      reportId: report.id,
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
    const pendingStudentFaults = await transaction.machineFaultReport.count({
      where: { machineId: report.machineId, status: "PENDING" },
    });
    if (unresolvedReports > 0 || pendingStudentFaults > 0) {
      return { success: true, machineReactivated: false };
    }

    await transaction.machine.update({
      where: { id: report.machineId },
      data: { status: "ACTIVE" },
    });
    return { success: true, machineReactivated: true };
  });
}
