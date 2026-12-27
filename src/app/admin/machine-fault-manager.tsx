"use client";

import { useActionState } from "react";

import { resolveMachineFaultAction } from "@/app/actions/maintenance";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type FaultReport = {
  id: string;
  reason: string;
  note: string | null;
  createdAt: Date;
  machine: { name: string; code: string };
  reportedBy: {
    fullName: string;
    blockNumber: string;
    apartmentNumber: string;
  };
};

function FaultReportCard({ report }: { report: FaultReport }) {
  const [state, action, pending] = useActionState(
    resolveMachineFaultAction,
    {},
  );
  return (
    <Card>
      <CardContent className="space-y-3 p-5">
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
        <p className="text-sm">
          {report.reason}
          {report.note ? ` — ${report.note}` : ""}
        </p>
        <p className="text-xs text-muted-foreground">
          {new Intl.DateTimeFormat("tr-TR", {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(report.createdAt)}
        </p>
        {state.error && (
          <p className="text-sm text-destructive" role="alert">
            {state.error}
          </p>
        )}
        {state.success && (
          <p className="text-sm text-green-800" role="status">
            {state.success}
          </p>
        )}
        <form action={action}>
          <input name="reportId" type="hidden" value={report.id} />
          <Button disabled={pending} type="submit">
            {pending ? "Kaydediliyor…" : "Makineyi yeniden kullanıma aç"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function MachineFaultManager({ reports }: { reports: FaultReport[] }) {
  return (
    <section aria-labelledby="student-faults-title" className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold" id="student-faults-title">
          Öğrenci arıza bildirimleri ({reports.length})
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Makine kontrol edilip onarıldıktan sonra yeniden kullanıma açın.
        </p>
      </div>
      {reports.length === 0 ? (
        <Card className="p-5 text-sm text-muted-foreground">
          Bekleyen öğrenci arıza bildirimi yok.
        </Card>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => (
            <li key={report.id}>
              <FaultReportCard report={report} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
