import { redirect } from "next/navigation";
import Link from "next/link";

import { auth } from "@/auth";
import { AdminAnalytics } from "@/app/admin/admin-analytics";
import { MaintenanceReportManager } from "@/app/admin/maintenance-report-manager";
import { MachineInventoryManager } from "@/app/admin/machine-inventory-manager";
import { getAdminDashboardData } from "@/lib/admin-analytics";
import { prisma } from "@/lib/prisma";
import { MachineFaultManager } from "@/app/admin/machine-fault-manager";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  const [{ machines, reports, analytics }, pendingRoomCount, faultReports] =
    await Promise.all([
      getAdminDashboardData(),
      prisma.roomChangeRequest.count({ where: { status: "PENDING" } }),
      prisma.machineFaultReport.findMany({
        where: { status: "PENDING" },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          reason: true,
          note: true,
          createdAt: true,
          machine: { select: { name: true, code: true } },
          reportedBy: {
            select: { fullName: true, blockNumber: true, apartmentNumber: true },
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
      <Link
        className="block rounded-lg border border-border bg-card p-5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        href="/admin/users"
      >
        <span className="font-semibold text-foreground">Hesap yönetimi</span>
        <span className="ml-2 text-sm text-muted-foreground">
          Onay bekleyen hesapları yönetin
        </span>
      </Link>
      <Link
        className="block rounded-lg border border-border bg-card p-5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        href="/admin/room-change-requests"
      >
        <span className="font-semibold text-foreground">
          Oda değişikliği talepleri
        </span>
        <span className="ml-2 text-sm text-muted-foreground">
          {pendingRoomCount} bekleyen
        </span>
      </Link>
      <AdminAnalytics analytics={analytics} />
      <MachineFaultManager reports={faultReports} />
      <MaintenanceReportManager reports={reports} />
      <MachineInventoryManager machines={machines} />
    </main>
  );
}
