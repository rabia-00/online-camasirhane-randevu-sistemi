"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { invalidateAdminDashboardData } from "@/lib/admin-analytics";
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
        ? "Kritik arıza kaydedildi. Makine kullanıma kapatıldı; ileri tarihli randevular kontrol edildi."
        : "Arıza bildiriminiz yöneticiye iletildi.",
    relocatedReservations: result.relocatedReservations,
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
