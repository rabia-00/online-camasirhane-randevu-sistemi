"use client";

import { MachineType, ReservationStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

import {
  cancelReservationAction,
  checkInReservationAction,
} from "@/app/actions/reservations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast-provider";
import { MACHINE_CYCLE } from "@/lib/machine-cycle";
import { FaultReportAction, SwapAction, SwapInbox } from "./reservation-actions";

type ReservationItem = {
  id: string;
  startTime: Date;
  endTime: Date;
  status: ReservationStatus;
  checkInCode: string;
  verificationCode: string;
  swapCount: number;
  checkedInAt: Date | null;
  maintenanceNotice: string | null;
  machine: {
    name: string;
    code: string;
    type: MachineType;
  };
};

type MyReservationsProps = {
  upcoming: ReservationItem[];
  active: ReservationItem[];
  past: ReservationItem[];
  now: Date;
  message?: { error?: string; success?: string };
};

type ReservationTab = "upcoming" | "active" | "past";

const tabs: { value: ReservationTab; label: string }[] = [
  { value: "upcoming", label: "Yaklaşan" },
  { value: "active", label: "Aktif" },
  { value: "past", label: "Geçmiş" },
];

const dateTimeFormatter = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "long",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatRemaining(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${hours.toString().padStart(2, "0")}:${minutes
    .toString()
    .padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
}

function Countdown({ endTime }: { endTime: Date }) {
  const [now, setNow] = useState(() => Date.now());
  const router = useRouter();
  const endsAt = new Date(endTime).getTime();

  useEffect(() => {
    const timer = window.setInterval(() => {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= endsAt) {
        window.clearInterval(timer);
        router.refresh();
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt, router]);

  const remaining = endsAt - now;
  return (
    <p aria-live="off" className="mt-2 font-semibold tabular-nums text-primary">
      {remaining > 0
        ? `Kalan süre: ${formatRemaining(remaining)}`
        : "Program süresi doldu"}
    </p>
  );
}

function CheckInSubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button disabled={pending} type="submit">
      {pending ? "Check-in yapılıyor..." : "Randevuyu Başlat (Check-in)"}
    </Button>
  );
}

function ReservationCard({
  reservation,
  now,
  allowCancellation,
}: {
  reservation: ReservationItem;
  now: Date;
  allowCancellation?: boolean;
}) {
  const [currentTime, setCurrentTime] = useState(now.getTime());
  const router = useRouter();
  const startTime = new Date(reservation.startTime);
  const endTime = new Date(reservation.endTime);
  const startsAt = startTime.getTime();
  const cancellationAllowed =
    allowCancellation &&
    startsAt - currentTime >= 30 * 60_000 &&
    ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(reservation.status);

  useEffect(() => {
    if (!allowCancellation) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setCurrentTime(current);
      if (current >= startsAt) {
        window.clearInterval(timer);
        router.refresh();
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [allowCancellation, router, startsAt]);

  useEffect(() => {
    if (!["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(reservation.status)) return;

    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 30_000);
    const refreshAt = [startsAt, startsAt + 15 * 60_000 + 65_000].filter(
      (timestamp) => timestamp > Date.now(),
    );
    const refreshTimers = refreshAt.map((timestamp) =>
      window.setTimeout(() => router.refresh(), timestamp - Date.now()),
    );

    return () => {
      window.clearInterval(timer);
      refreshTimers.forEach((refreshTimer) =>
        window.clearTimeout(refreshTimer),
      );
    };
  }, [reservation.status, router, startsAt]);

  const checkInWindowOpen =
    currentTime >= startsAt && currentTime <= startsAt + 15 * 60_000;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">
          {reservation.machine.name} · {reservation.machine.code}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          {reservation.machine.type === MachineType.WASHER
            ? "Yıkama"
            : "Kurutma"}{" "}
          · {Math.round((endTime.getTime() - startTime.getTime()) / 60_000)} dk
          yıkama + {MACHINE_CYCLE.unloadMinutes} dk boşaltma
        </p>
      </CardHeader>
      <CardContent>
        <p className="text-sm">
          {dateTimeFormatter.format(startTime)} –{" "}
          {dateTimeFormatter.format(endTime)}
        </p>
        {reservation.maintenanceNotice && (
          <p
            className="mt-3 rounded-md border border-amber-700 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100"
            role="status"
          >
            {reservation.maintenanceNotice}
          </p>
        )}
        {["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(
          reservation.status,
        ) && (
          <p className="mt-3 text-sm">
            Check-in kodunuz:{" "}
            <span className="font-bold tabular-nums tracking-widest">
              {reservation.checkInCode}
            </span>
          </p>
        )}
        {["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(
          reservation.status,
        ) &&
          currentTime <= endTime.getTime() + MACHINE_CYCLE.unloadMinutes * 60_000 && (
            <div className="mt-3 rounded-md border p-3">
              <p className="text-sm">
                Doğrulama fişi:{" "}
                <span className="font-bold tracking-widest">
                  {reservation.verificationCode}
                </span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Bu kod çamaşırhanede randevunun sana ait olduğunu doğrulamak
                için tekil fiştir; iptal veya takas durumunda yenilenir.
              </p>
            </div>
          )}
        {["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(
          reservation.status,
        ) && reservation.checkedInAt && (
          <p className="mt-3 text-sm font-medium text-primary">
            Check-in tamamlandı
          </p>
        )}
        {["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(
          reservation.status,
        ) &&
          !reservation.checkedInAt &&
          checkInWindowOpen && (
            <form action={checkInReservationAction} className="mt-4 space-y-3">
              <input
                name="reservationId"
                type="hidden"
                value={reservation.id}
              />
              <label className="block text-sm font-medium">
                6 haneli onay kodu
                <input
                  autoComplete="off"
                  className="mt-1 block min-h-11 w-full max-w-48 rounded-md border bg-background px-3 py-2 tracking-widest"
                  inputMode="numeric"
                  maxLength={6}
                  minLength={6}
                  name="confirmationCode"
                  pattern="[0-9]{6}"
                  required
                  type="text"
                />
              </label>
              <CheckInSubmitButton />
            </form>
          )}
        {reservation.status === "NO_SHOW" && (
          <p className="mt-3 text-sm font-medium text-destructive">
            Check-in yapılmadığı için gelmedi olarak işaretlendi.
          </p>
        )}
        {allowCancellation && (
          <div className="mt-4">
            {cancellationAllowed ? (
              <form action={cancelReservationAction}>
                <input
                  name="reservationId"
                  type="hidden"
                  value={reservation.id}
                />
                <Button type="submit" variant="destructive">
                  Randevuyu iptal et
                </Button>
              </form>
            ) : (
              <p className="text-sm text-muted-foreground">
                Başlangıca 30 dakikadan az kaldığı için iptal edilemez.
              </p>
            )}
            {["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(
              reservation.status,
            ) &&
              reservation.swapCount < 1 &&
              startsAt - currentTime >= 30 * 60_000 && (
                <SwapAction reservationId={reservation.id} />
              )}
          </div>
        )}
        {["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(
          reservation.status,
        ) &&
          reservation.status !== "REASSIGNED_FAULT" &&
          currentTime >= startsAt - 30 * 60_000 &&
          currentTime <= endTime.getTime() + MACHINE_CYCLE.unloadMinutes * 60_000 && (
            <FaultReportAction reservationId={reservation.id} />
          )}
        {reservation.status === "CANCELLED" && (
          <p className="mt-3 text-sm font-medium text-muted-foreground">
            İptal edildi
          </p>
        )}
        {reservation.status === "CANCELLED_FAULT" && (
          <p className="mt-3 text-sm font-medium text-muted-foreground">
            Makine arızası nedeniyle iptal edildi; aylık hakkınız iade edildi.
          </p>
        )}
        {reservation.status === "COMPLETED" && (
          <p className="mt-3 text-sm font-medium text-muted-foreground">
            Tamamlandı
          </p>
        )}
        {!allowCancellation &&
          ["CONFIRMED", "REASSIGNED_FAULT", "SWAPPED"].includes(
            reservation.status,
          ) &&
          startTime.getTime() <= currentTime &&
          endTime.getTime() > currentTime && <Countdown endTime={endTime} />}
      </CardContent>
    </Card>
  );
}

export function MyReservations({
  upcoming,
  active,
  past,
  now,
  message,
}: MyReservationsProps) {
  const [selectedTab, setSelectedTab] = useState<ReservationTab>("upcoming");
  const { toast } = useToast();
  const currentReservations = {
    upcoming,
    active,
    past,
  }[selectedTab];

  useEffect(() => {
    if (message?.success) {
      toast({ title: "İşlem tamamlandı", description: message.success });
    } else if (message?.error) {
      toast({
        title: "İşlem tamamlanamadı",
        description: message.error,
        variant: "destructive",
      });
    }
  }, [message, toast]);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6">
        <h1 className="mt-2 text-3xl font-bold text-foreground">
          Randevularım
        </h1>
      </header>
      <SwapInbox />
      <div
        aria-label="Randevu durumu"
        className="mb-6 flex flex-wrap gap-2"
        role="tablist"
      >
        {tabs.map((tab) => (
          <Button
            aria-selected={selectedTab === tab.value}
            id={`reservations-tab-${tab.value}`}
            key={tab.value}
            onClick={() => setSelectedTab(tab.value)}
            role="tab"
            type="button"
            variant={selectedTab === tab.value ? "secondary" : "outline"}
          >
            {tab.label} (
            {
              {
                upcoming: upcoming.length,
                active: active.length,
                past: past.length,
              }[tab.value]
            }
            )
          </Button>
        ))}
      </div>
      <section
        aria-labelledby={`reservations-tab-${selectedTab}`}
        className="space-y-4"
        role="tabpanel"
      >
        {currentReservations.length > 0 ? (
          currentReservations.map((reservation) => (
            <ReservationCard
              allowCancellation={selectedTab === "upcoming"}
              key={reservation.id}
              now={now}
              reservation={reservation}
            />
          ))
        ) : (
          <Card className="p-6 text-sm text-muted-foreground" role="status">
            {selectedTab === "upcoming"
              ? "Yaklaşan randevunuz bulunmuyor."
              : selectedTab === "active"
                ? "Şu anda devam eden randevunuz bulunmuyor."
                : "Geçmiş randevunuz bulunmuyor."}
          </Card>
        )}
      </section>
    </main>
  );
}
