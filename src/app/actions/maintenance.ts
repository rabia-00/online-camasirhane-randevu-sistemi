"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { invalidateAdminDashboardData } from "@/lib/admin-analytics";
import { prisma } from "@/lib/prisma";
import {
  type MaintenanceActionState,
  maintenanceReportSchema,
  maintenanceReportStatusSchema,
} from "@/lib/maintenance-schemas";
import {
  createMaintenanceReport,
  updateMaintenanceReportStatus,
} from "@/lib/maintenance";

async function requireUser() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }
  return session.user;
}

async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }
}

function refreshMaintenanceViews() {
  invalidateAdminDashboardData();
  for (const path of [
    "/maintenance",
    "/admin",
    "/machines",
    "/reservations",
    "/my-reservations",
  ]) {
    revalidatePath(path);
  }
}

export async function createMaintenanceReportAction(
  _previousState: MaintenanceActionState,
  formData: FormData,
): Promise<MaintenanceActionState> {
  const user = await requireUser();
  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      status: true,
      role: true,
      isActive: true,
      blockNumber: true,
      apartmentNumber: true,
    },
  });
  if (!account) {
    return {
      error: "Hesap bilgisi bulunamadı. Lütfen yeniden giriş yapın.",
    };
  }
  const isActiveAdmin = account.role === "ADMIN" && account.isActive;
  const isApprovedResident =
    account.role === "RESIDENT" &&
    account.status === "APPROVED" &&
    account.isActive &&
    Boolean(account.blockNumber.trim()) &&
    Boolean(account.apartmentNumber.trim());
  if (!isActiveAdmin && !isApprovedResident) {
    return {
      error:
        account.status === "REJECTED" || !account.isActive
          ? "Hesap başvurunuz reddedildi. Bakım bildirimi gönderemezsiniz. Lütfen yurt yönetimiyle iletişime geçin."
          : "Hesabınız yurt yönetimi onayı bekliyor. Onaylanana kadar bakım bildirimi gönderemezsiniz.",
    };
  }

  const parsed = maintenanceReportSchema.safeParse({
    machineId: formData.get("machineId"),
    category: formData.get("category"),
    severity: formData.get("severity"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Arıza bilgilerini kontrol edin.",
    };
  }

  const result = await createMaintenanceReport(user.id, parsed.data);
  if (!result.success) {
    return {
      error:
        "Seçilen makine artık kullanıma açık değil. Sayfayı yenileyip başka bir makine seçin.",
    };
  }

  refreshMaintenanceViews();
  return {
    success:
      parsed.data.severity === "CRITICAL"
        ? "Kritik arıza kaydedildi. Makine kullanıma kapatıldı ve üzerindeki onaylı randevular iptal edildi."
        : "Arıza bildiriminiz yöneticiye iletildi.",
    cancelledReservations: result.cancelledReservations,
  };
}

export async function updateMaintenanceReportStatusAction(
  _previousState: MaintenanceActionState,
  formData: FormData,
): Promise<MaintenanceActionState> {
  await requireAdmin();
  const parsed = maintenanceReportStatusSchema.safeParse({
    reportId: formData.get("reportId"),
    status: formData.get("status"),
  });
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Arıza durumu bilgilerini kontrol edin.",
    };
  }

  const result = await updateMaintenanceReportStatus(
    parsed.data.reportId,
    parsed.data.status,
  );
  if (!result.success) {
    return {
      error:
        result.reason === "REPORT_NOT_FOUND"
          ? "Arıza bildirimi bulunamadı."
          : "Bu arıza bildirimi daha önce çözüldü.",
    };
  }

  refreshMaintenanceViews();
  return {
    success:
      parsed.data.status === "RESOLVED"
        ? result.machineReactivated
          ? "Arıza çözüldü ve makine yeniden kullanıma açıldı."
          : "Arıza çözüldü. Makinede başka açık bildirim olduğu için kullanım dışı durumu korundu."
        : "Arıza inceleme sürecine alındı.",
  };
}

export async function resolveMachineFaultAction(
  _previousState: MaintenanceActionState,
  formData: FormData,
): Promise<MaintenanceActionState> {
  await requireAdmin();
  const reportId = formData.get("reportId");
  if (typeof reportId !== "string" || !reportId) {
    return { error: "Arıza bildirimi seçimi geçersiz." };
  }

  const result = await prisma.$transaction(async (transaction) => {
    const report = await transaction.machineFaultReport.findUnique({
      where: { id: reportId },
      select: { id: true, machineId: true },
    });
    if (!report) return "not-pending" as const;
    await transaction.$queryRaw`SELECT "id" FROM "Machine" WHERE "id" = ${report.machineId} FOR UPDATE`;
    await transaction.$queryRaw`SELECT "id" FROM "MachineFaultReport" WHERE "id" = ${report.id} FOR UPDATE`;
    const lockedReport = await transaction.machineFaultReport.findUnique({
      where: { id: report.id },
      select: { status: true },
    });
    if (lockedReport?.status !== "PENDING") return "not-pending" as const;
    await transaction.machineFaultReport.update({
      where: { id: report.id },
      data: { status: "RESOLVED", resolvedAt: new Date() },
    });
    const otherReports = await transaction.machineFaultReport.count({
      where: {
        machineId: report.machineId,
        id: { not: report.id },
        status: "PENDING",
      },
    });
    const maintenanceReports = await transaction.maintenanceReport.count({
      where: {
        machineId: report.machineId,
        status: { in: ["OPEN", "IN_PROGRESS"] },
      },
    });
    if (otherReports === 0 && maintenanceReports === 0) {
      await transaction.machine.update({
        where: { id: report.machineId },
        data: { status: "ACTIVE" },
      });
      return "active" as const;
    }
    return "resolved" as const;
  });

  if (result === "not-pending") {
    return { error: "Bekleyen arıza bildirimi bulunamadı." };
  }
  refreshMaintenanceViews();
  return {
    success:
      result === "active"
        ? "Makine yeniden kullanıma açıldı."
        : "Bildirim çözüldü; makinede başka açık bildirim olduğu için kullanım dışı durumu korundu.",
  };
}
