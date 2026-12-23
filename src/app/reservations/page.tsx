import { MachineType } from "@prisma/client";
import { redirect } from "next/navigation";

import { createReservationAction } from "@/app/actions/reservations";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDailyAvailability, LAUNDRY_SCHEDULE } from "@/lib/availability";
import { getReservationResultMessage } from "@/lib/reservation-messages";
import { reservationRequestSchema } from "@/lib/reservation-schemas";

const machineTypeLabels: Record<MachineType, string> = {
  WASHER: "Yıkama makinesi",
  DRYER: "Kurutma makinesi",
};

const timeFormatter = new Intl.DateTimeFormat("tr-TR", {
  timeZone: LAUNDRY_SCHEDULE.timeZone,
  hour: "2-digit",
  minute: "2-digit",
});

function todayInIstanbul() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: LAUNDRY_SCHEDULE.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${values.year}-${values.month}-${values.day}`;
}

export default async function ReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; result?: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const params = await searchParams;
  const dateResult = reservationRequestSchema.shape.date.safeParse(params.date);
  const date = dateResult.success ? dateResult.data : todayInIstanbul();
  const now = new Date();
  const [washers, dryers] = await Promise.all([
    getDailyAvailability(date, MachineType.WASHER, now),
    getDailyAvailability(date, MachineType.DRYER, now),
  ]);
  const message = getReservationResultMessage(params.result);
  const dateError =
    params.date && !dateResult.success
      ? "Seçilen tarih geçersiz. Bugünün uygun saatleri gösteriliyor."
      : undefined;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6">
        <p className="text-sm font-semibold text-primary">Sakin paneli</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          Randevu oluştur
        </h1>
        <p className="mt-2 text-muted-foreground">
          Çalışma saatleri 07:00–23:00 arasındadır. Randevular arasında 15
          dakika hazırlık süresi bırakılır.
        </p>
      </header>

      <Card className="mb-6">
        <CardContent className="p-6">
          <form
            action="/reservations"
            className="flex flex-wrap items-end gap-3"
          >
            <label className="text-sm font-medium">
              Randevu tarihi
              <input
                className="mt-1 block min-h-10 rounded-md border bg-background px-3 py-2"
                defaultValue={date}
                name="date"
                required
                type="date"
              />
            </label>
            <Button type="submit" variant="outline">
              Saatleri göster
            </Button>
          </form>
        </CardContent>
      </Card>

      {(message || dateError) && (
        <div
          className={`mb-6 rounded-lg border p-4 text-sm ${
            message?.error || dateError
              ? "border-destructive/50 bg-destructive/5 text-destructive"
              : "border-green-700/30 bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-100"
          }`}
          role={message?.error || dateError ? "alert" : "status"}
        >
          {message?.error || dateError || message?.success}
        </div>
      )}

      {[washers, dryers].map((availability) => (
        <section className="mb-8" key={availability.machineType}>
          <h2 className="mb-4 text-2xl font-semibold">
            {machineTypeLabels[availability.machineType]}
          </h2>
          {availability.machines.length === 0 ? (
            <Card className="p-6 text-sm text-muted-foreground">
              Bu türde aktif makine bulunmuyor.
            </Card>
          ) : (
            <ul className="grid gap-4 lg:grid-cols-2">
              {availability.machines.map((machine) => {
                const availableSlots = machine.slots.filter(
                  (slot) => !slot.disabled,
                );

                return (
                  <li key={machine.id}>
                    <Card className="h-full">
                      <CardHeader>
                        <CardTitle className="text-xl">
                          {machine.name} · {machine.code}
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">
                          {machine.capacityKg} kg · {machine.durationMinutes}{" "}
                          dakika
                        </p>
                      </CardHeader>
                      <CardContent>
                        {availableSlots.length === 0 ? (
                          <p className="text-sm text-muted-foreground">
                            Bu tarihte uygun saat kalmadı.
                          </p>
                        ) : (
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {availableSlots.map((slot) => (
                              <form
                                action={createReservationAction}
                                key={slot.startTime.toISOString()}
                              >
                                <input
                                  name="machineId"
                                  type="hidden"
                                  value={machine.id}
                                />
                                <input name="date" type="hidden" value={date} />
                                <input
                                  name="startTime"
                                  type="hidden"
                                  value={slot.startTime.toISOString()}
                                />
                                <Button
                                  className="w-full"
                                  size="sm"
                                  type="submit"
                                  variant="outline"
                                >
                                  {timeFormatter.format(slot.startTime)}
                                </Button>
                              </form>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
}
