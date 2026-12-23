import { Download } from "lucide-react";

import {
  ANALYTICS_WEEKDAY_LABELS,
  type AdminAnalytics,
} from "@/lib/admin-analytics";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const hours = Array.from({ length: 16 }, (_, index) => index + 7);
const percentFormatter = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 1,
});

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold" aria-label={`${label}: ${value}`}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}

export function AdminAnalytics({ analytics }: { analytics: AdminAnalytics }) {
  return (
    <section aria-labelledby="analytics-title" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold" id="analytics-title">
            Kullanım analitiği
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Güncel gün ve hafta özeti; saatler Türkiye saatine göredir.
          </p>
        </div>
        <Button asChild variant="outline">
          <a href="/api/admin/analytics/export">
            <Download aria-hidden="true" />
            Makine raporunu CSV indir
          </a>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <SummaryCard
          label="Bugünkü randevular"
          value={String(analytics.todayReservationCount)}
        />
        <SummaryCard
          label="Bu haftaki randevular"
          value={String(analytics.weekReservationCount)}
        />
        <SummaryCard
          label="Haftalık makine doluluğu"
          value={`${percentFormatter.format(analytics.weeklyOccupancyPercent)}%`}
        />
        <SummaryCard
          label="Haftalık iptal oranı"
          value={`${percentFormatter.format(analytics.cancellationPercent)}%`}
        />
        <SummaryCard
          label="Haftalık gelmeme oranı"
          value={`${percentFormatter.format(analytics.noShowPercent)}%`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Haftalık yoğunluk dağılımı</CardTitle>
          <p className="text-sm text-muted-foreground">
            Tamamlanan ve onaylanan randevular, başlangıç saatine göre sayılır.
          </p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[48rem] border-collapse text-sm">
              <caption className="sr-only">
                Haftanın günlerine ve saatlerine göre onaylanan ve tamamlanan
                randevu sayıları
              </caption>
              <thead>
                <tr>
                  <th
                    className="border-b p-2 text-left font-semibold"
                    scope="col"
                  >
                    Gün
                  </th>
                  {hours.map((hour) => (
                    <th
                      className="border-b p-2 text-center font-semibold"
                      key={hour}
                      scope="col"
                    >
                      {String(hour).padStart(2, "0")}:00
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {analytics.density.map((day, dayIndex) => (
                  <tr key={ANALYTICS_WEEKDAY_LABELS[dayIndex]}>
                    <th
                      className="border-b p-2 text-left font-medium"
                      scope="row"
                    >
                      {ANALYTICS_WEEKDAY_LABELS[dayIndex]}
                    </th>
                    {day.map((count, hourIndex) => (
                      <td
                        className="border-b p-2 text-center tabular-nums"
                        key={hours[hourIndex]}
                      >
                        {count}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Makine bazlı çalışma ve arıza sayısı</CardTitle>
          <p className="text-sm text-muted-foreground">
            Çalışma sayısı tamamlanmış randevuları, arıza sayısı ise tüm
            bildirimleri kapsar.
          </p>
        </CardHeader>
        <CardContent>
          {analytics.machines.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Raporlanacak makine bulunmuyor.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-sm">
                <caption className="sr-only">
                  Makine koduna göre toplam çalışma ve arıza bildirimi sayısı
                </caption>
                <thead>
                  <tr>
                    <th className="border-b p-2 text-left" scope="col">
                      Makine
                    </th>
                    <th className="border-b p-2 text-right" scope="col">
                      Toplam çalışma
                    </th>
                    <th className="border-b p-2 text-right" scope="col">
                      Arıza bildirimi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.machines.map((machine) => (
                    <tr key={machine.id}>
                      <th className="border-b p-2 text-left" scope="row">
                        {machine.name} ({machine.code})
                      </th>
                      <td className="border-b p-2 text-right tabular-nums">
                        {machine.workCount}
                      </td>
                      <td className="border-b p-2 text-right tabular-nums">
                        {machine.maintenanceCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
