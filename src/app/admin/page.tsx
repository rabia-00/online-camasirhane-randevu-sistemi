import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { MaintenanceReportManager } from "@/app/admin/maintenance-report-manager";
import { MachineInventoryManager } from "@/app/admin/machine-inventory-manager";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  const [machines, reports] = await Promise.all([
    prisma.machine.findMany({
      orderBy: [{ type: "asc" }, { code: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        type: true,
        capacityKg: true,
        durationMinutes: true,
        status: true,
      },
    }),
    prisma.maintenanceReport.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 100,
      select: {
        id: true,
        category: true,
        severity: true,
        description: true,
        status: true,
        createdAt: true,
        machine: { select: { name: true, code: true, status: true } },
        reportedBy: {
          select: {
            fullName: true,
            blockNumber: true,
            apartmentNumber: true,
          },
        },
      },
    }),
  ]);

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <p className="text-sm font-semibold text-primary">Yönetici alanı</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          Yönetici paneli
        </h1>
        <p className="mt-2 text-muted-foreground">
          Arıza bildirimlerini yönetin ve makine envanterini güncelleyin.
        </p>
      </header>
      <MaintenanceReportManager reports={reports} />
      <MachineInventoryManager machines={machines} />
    </main>
  );
}
