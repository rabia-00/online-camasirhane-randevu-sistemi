import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { MachineStatusBadge } from "@/components/machine-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

const machineTypeLabels = {
  WASHER: "Yıkama makinesi",
  DRYER: "Kurutma makinesi",
} as const;

export default async function MachinesPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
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
    <main className="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6">
        <p className="text-sm font-semibold text-primary">Sakin paneli</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          Makine envanteri
        </h1>
        <p className="mt-2 text-muted-foreground">
          Makinelerin kapasitesini, program süresini ve güncel durumunu
          görüntüleyin.
        </p>
      </header>

      {machines.length === 0 ? (
        <Card className="p-6 text-center">
          <CardTitle>Henüz makine eklenmemiş</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            Envanter hazır olduğunda makineler burada listelenecek.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {machines.map((machine) => (
            <li key={machine.id}>
              <Card className="h-full">
                <CardHeader className="gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {machineTypeLabels[machine.type]} · {machine.code}
                      </p>
                      <CardTitle className="mt-2 text-xl">
                        {machine.name}
                      </CardTitle>
                    </div>
                    <MachineStatusBadge status={machine.status} />
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg border bg-muted/50 p-3">
                    <p className="text-muted-foreground">Kapasite</p>
                    <p className="mt-1 font-semibold">
                      {machine.capacityKg} kg
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/50 p-3">
                    <p className="text-muted-foreground">Program süresi</p>
                    <p className="mt-1 font-semibold">
                      {machine.durationMinutes} dakika
                    </p>
                  </div>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
