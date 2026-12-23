import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { MaintenanceReportForm } from "@/app/maintenance/maintenance-report-form";
import { prisma } from "@/lib/prisma";

export default async function MaintenancePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const [machines, reports] = await Promise.all([
    prisma.machine.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ type: "asc" }, { code: "asc" }],
      select: { id: true, name: true, code: true, type: true },
    }),
    prisma.maintenanceReport.findMany({
      where: { reportedById: session.user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        category: true,
        severity: true,
        description: true,
        status: true,
        createdAt: true,
        machine: { select: { name: true, code: true } },
      },
    }),
  ]);

  return <MaintenanceReportForm machines={machines} reports={reports} />;
}
