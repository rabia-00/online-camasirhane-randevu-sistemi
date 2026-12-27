"use client";

import { useActionState } from "react";

import { updateMaintenanceReportStatusAction } from "@/app/actions/maintenance";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MaintenanceActionState } from "@/lib/maintenance-schemas";
import { maintenanceCategoryLabels } from "@/lib/maintenance-schemas";

type AdminReport = {
  id: string;
  category: keyof typeof maintenanceCategoryLabels;
  severity: "NON_CRITICAL" | "CRITICAL";
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: Date | string;
  machine: { name: string; code: string; status: string };
  reportedBy: {
    fullName: string;
    blockNumber: string;
    apartmentNumber: string;
  };
};

const statusLabels = {
  OPEN: "Yeni",
  IN_PROGRESS: "İnceleniyor",
  RESOLVED: "Çözüldü",
} as const;

const initialState: MaintenanceActionState = {};

function formatReportCreatedAt(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return "Tarih bilgisi yok";
  }

  try {
    return new Intl.DateTimeFormat("tr-TR", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date);
  } catch {
    return "Tarih bilgisi yok";
  }
}

function MaintenanceReportCard({ report }: { report: AdminReport }) {
  const [state, action, pending] = useActionState(
    updateMaintenanceReportStatusAction,
    initialState,
  );

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold">
              {report.machine.name} · {report.machine.code}
            </h3>
            <p className="text-sm text-muted-foreground">
              Bildiren: {report.reportedBy.fullName} · Blok{" "}
              {report.reportedBy.blockNumber}, Daire{" "}
              {report.reportedBy.apartmentNumber}
            </p>
          </div>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              report.severity === "CRITICAL"
                ? "border-destructive text-destructive"
                : "text-muted-foreground"
            }`}
          >
            {report.severity === "CRITICAL" ? "Kritik" : "Normal"} ·{" "}
            {statusLabels[report.status]}
          </span>
        </div>
        <p className="text-sm">
          {maintenanceCategoryLabels[report.category]} — {report.description}
        </p>
        <p className="text-xs text-muted-foreground">
          Makine durumu:{" "}
          {report.machine.status === "ACTIVE" ? "Kullanımda" : "Kullanım dışı"}
          {" · "}
          {formatReportCreatedAt(report.createdAt)}
        </p>
        {state.error && (
          <p className="text-sm font-medium text-destructive" role="alert">
            {state.error}
          </p>
        )}
        {state.success && (
          <p
            className="text-sm font-medium text-green-800 dark:text-green-300"
            role="status"
          >
            {state.success}
          </p>
        )}
        {report.status !== "RESOLVED" && (
          <div className="flex flex-wrap gap-2">
            {report.status === "OPEN" && (
              <form action={action}>
                <input name="reportId" type="hidden" value={report.id} />
                <input name="status" type="hidden" value="IN_PROGRESS" />
                <Button disabled={pending} type="submit" variant="outline">
                  {pending ? "Kaydediliyor…" : "İncelemeye al"}
                </Button>
              </form>
            )}
            <form action={action}>
              <input name="reportId" type="hidden" value={report.id} />
              <input name="status" type="hidden" value="RESOLVED" />
              <Button disabled={pending} type="submit">
                {pending ? "Kaydediliyor…" : "Çözüldü, makineyi aç"}
              </Button>
            </form>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function MaintenanceReportManager({
  reports,
}: {
  reports: AdminReport[];
}) {
  return (
    <section aria-labelledby="maintenance-reports-title" className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold" id="maintenance-reports-title">
          Arıza bildirimleri ({reports.length})
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Bildirimleri inceleyin; çözüm sonrası ilgili makine otomatik olarak
          kullanıma açılır.
        </p>
      </div>
      {reports.length === 0 ? (
        <Card className="p-5 text-sm text-muted-foreground" role="status">
          Henüz arıza bildirimi yok.
        </Card>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li key={report.id}>
              <MaintenanceReportCard report={report} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
