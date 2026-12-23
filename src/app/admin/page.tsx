import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AdminAnalytics } from "@/app/admin/admin-analytics";
import { MaintenanceReportManager } from "@/app/admin/maintenance-report-manager";
import { MachineInventoryManager } from "@/app/admin/machine-inventory-manager";
import { getAdminDashboardData } from "@/lib/admin-analytics";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  const { machines, reports, analytics } = await getAdminDashboardData();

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
      <AdminAnalytics analytics={analytics} />
      <MaintenanceReportManager reports={reports} />
      <MachineInventoryManager machines={machines} />
    </main>
  );
}
