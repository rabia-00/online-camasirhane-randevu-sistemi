import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { MachineInventoryManager } from "@/app/admin/machine-inventory-manager";
import { prisma } from "@/lib/prisma";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  const machines = await prisma.machine.findMany({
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
  });

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <p className="text-sm font-semibold text-primary">Yönetici alanı</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          Makine envanteri yönetimi
        </h1>
        <p className="mt-2 text-muted-foreground">
          Makineleri ekleyin, düzenleyin, durumlarını güncelleyin veya silin.
        </p>
      </header>
      <MachineInventoryManager machines={machines} />
    </main>
  );
}
