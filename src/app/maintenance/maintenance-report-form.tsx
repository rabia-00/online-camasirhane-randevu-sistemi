"use client";

import { useActionState } from "react";

import { createMaintenanceReportAction } from "@/app/actions/maintenance";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { MaintenanceActionState } from "@/lib/maintenance-schemas";
import {
  maintenanceCategoryLabels,
  maintenanceCategoryOptions,
} from "@/lib/maintenance-schemas";

type MachineOption = {
  id: string;
  name: string;
  code: string;
  type: "WASHER" | "DRYER";
};

type ResidentReport = {
  id: string;
  category: keyof typeof maintenanceCategoryLabels;
  severity: "NON_CRITICAL" | "CRITICAL";
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: Date;
  machine: { name: string; code: string };
};

const initialState: MaintenanceActionState = {};
const inputClassName =
  "mt-1 min-h-11 w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const statusLabels = {
  OPEN: "Yeni",
  IN_PROGRESS: "İnceleniyor",
  RESOLVED: "Çözüldü",
} as const;

export function MaintenanceReportForm({
  machines,
  reports,
}: {
  machines: MachineOption[];
  reports: ResidentReport[];
}) {
  const [state, action, pending] = useActionState(
    createMaintenanceReportAction,
    initialState,
  );

  return (
    <main className="mx-auto min-h-screen max-w-3xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <p className="text-sm font-semibold text-primary">Sakin paneli</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          Arıza bildirimi
        </h1>
        <p className="mt-2 text-muted-foreground">
          Makine arızasını bildirin. Kritik arıza seçilirse makine hemen
          kullanıma kapatılır ve yaklaşan randevular için alternatif aranır.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Yeni arıza bildir</CardTitle>
        </CardHeader>
        <CardContent>
          {machines.length === 0 ? (
            <p className="rounded-lg border bg-muted/50 p-4 text-sm text-muted-foreground">
              Bildirilebilecek kullanıma açık makine bulunmuyor.
            </p>
          ) : (
            <form action={action} className="grid gap-4">
              <label className="text-sm font-medium">
                Makine
                <select
                  className={inputClassName}
                  defaultValue=""
                  name="machineId"
                  required
                >
                  <option disabled value="">
                    Makine seçin
                  </option>
                  {machines.map((machine) => (
                    <option key={machine.id} value={machine.id}>
                      {machine.name} · {machine.code} ·{" "}
                      {machine.type === "WASHER" ? "Yıkama" : "Kurutma"}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-medium">
                Arıza kategorisi
                <select
                  className={inputClassName}
                  defaultValue=""
                  name="category"
                  required
                >
                  <option disabled value="">
                    Kategori seçin
                  </option>
                  {maintenanceCategoryOptions.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-sm font-medium">
                Öncelik
                <select
                  className={inputClassName}
                  defaultValue="NON_CRITICAL"
                  name="severity"
                >
                  <option value="NON_CRITICAL">Normal arıza</option>
                  <option value="CRITICAL">
                    Kritik — makineyi hemen kapat
                  </option>
                </select>
              </label>

              <label className="text-sm font-medium">
                Açıklama
                <textarea
                  className={`${inputClassName} min-h-28 resize-y`}
                  maxLength={1000}
                  minLength={10}
                  name="description"
                  placeholder="Arızayı ve ne zaman başladığını açıklayın."
                  required
                />
              </label>

              {state.error && (
                <p
                  className="text-sm font-medium text-destructive"
                  role="alert"
                >
                  {state.error}
                </p>
              )}
              {state.success && (
                <div
                  className="space-y-1 text-sm font-medium text-green-800 dark:text-green-300"
                  role="status"
                >
                  <p>{state.success}</p>
                  {((state.relocatedReservations ?? 0) > 0 ||
                    (state.cancelledReservations ?? 0) > 0) && (
                    <p>
                      {state.relocatedReservations ?? 0} randevu alternatif
                      makineye aktarıldı; {state.cancelledReservations ?? 0}{" "}
                      randevu için iptal bildirimi gönderildi.
                    </p>
                  )}
                </div>
              )}
              <Button
                className="w-full sm:w-fit"
                disabled={pending}
                type="submit"
              >
                {pending ? "Bildiriliyor…" : "Arızayı bildir"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <section aria-labelledby="resident-reports-title" className="space-y-4">
        <h2 className="text-2xl font-bold" id="resident-reports-title">
          Bildirimlerim
        </h2>
        {reports.length === 0 ? (
          <Card className="p-5 text-sm text-muted-foreground" role="status">
            Henüz arıza bildiriminiz yok.
          </Card>
        ) : (
          <ul className="space-y-3">
            {reports.map((report) => (
              <li key={report.id}>
                <Card>
                  <CardContent className="space-y-2 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">
                        {report.machine.name} · {report.machine.code}
                      </p>
                      <span className="rounded-full border px-3 py-1 text-xs font-medium">
                        {statusLabels[report.status]}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {maintenanceCategoryLabels[report.category]} ·{" "}
                      {report.severity === "CRITICAL" ? "Kritik" : "Normal"}
                    </p>
                    <p className="text-sm">{report.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat("tr-TR", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(report.createdAt)}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
