"use client";

import { MachineType, type MachineStatus } from "@prisma/client";
import {
  Check,
  CircleX,
  LoaderCircle,
  WashingMachine,
  Wind,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { createReservationAction } from "@/app/actions/reservations";
import { MachineStatusBadge } from "@/components/machine-status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MACHINE_CYCLE } from "@/lib/machine-cycle";
import { MachineUsageGuide } from "@/components/machine-usage-guide";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast-provider";
import type { AvailabilitySlot, SlotStatus } from "@/lib/availability";

type BookingMachine = {
  id: string;
  name: string;
  code: string;
  type: MachineType;
  status: MachineStatus;
  capacityKg: number;
  slots: AvailabilitySlot[];
};

type SelectedSlot = {
  machine: BookingMachine;
  slot: AvailabilitySlot;
};

type MyReservationSlot = {
  machineId: string;
  startTime: string;
};

type ActiveUserReservation = {
  id: string;
  machineId: string;
  startTime: string;
  date: string;
  machineType: MachineType;
};

type ReservationBookingProps = {
  date: string;
  minDate: string;
  maxDate: string;
  activeReservationTypes: MachineType[];
  activeUserReservations: ActiveUserReservation[];
  machines: BookingMachine[];
  myReservations: MyReservationSlot[];
  focusedReservation?: ActiveUserReservation;
  resultMessage?: { error?: string; success?: string };
  dateError?: string;
  recommendation?: SelectedSlot;
};

const typeLabels: Record<MachineType, string> = {
  WASHER: "Yıkama makinesi",
  DRYER: "Kurutma makinesi",
};

const statusLabels: Record<SlotStatus, string> = {
  AVAILABLE: "Müsait",
  OCCUPIED: "Dolu",
  PAST: "Geçti",
};

const timeFormatter = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  hour: "2-digit",
  minute: "2-digit",
});

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  dateStyle: "long",
});

const filters: {
  value: "ALL" | MachineType | "AVAILABLE";
  label: string;
}[] = [
  { value: "ALL", label: "Tümü" },
  { value: MachineType.WASHER, label: "Yıkama" },
  { value: MachineType.DRYER, label: "Kurutma" },
  { value: "AVAILABLE", label: "Sadece müsaitler" },
];

function ReservationSubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();

  return (
    <Button className="w-full sm:w-auto" disabled={pending} type="submit">
      {pending && (
        <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
      )}
      {pending ? "Randevu oluşturuluyor..." : label}
    </Button>
  );
}

function getSlotStatusIcon(status: SlotStatus) {
  if (status === "AVAILABLE") {
    return <Check aria-hidden="true" className="h-3 w-3" />;
  }
  if (status === "OCCUPIED") {
    return <CircleX aria-hidden="true" className="h-3 w-3" />;
  }
  return (
    <span aria-hidden="true" className="text-[10px] font-bold">
      —
    </span>
  );
}

export function ReservationBooking({
  date,
  minDate,
  maxDate,
  activeReservationTypes,
  activeUserReservations,
  machines,
  myReservations,
  focusedReservation,
  resultMessage,
  dateError,
  recommendation,
}: ReservationBookingProps) {
  const [filter, setFilter] = useState<"ALL" | MachineType | "AVAILABLE">(
    "ALL",
  );
  const [selected, setSelected] = useState<SelectedSlot>();
  const [highlightedSlotKey, setHighlightedSlotKey] = useState<string>();
  const [limitMessageMachineId, setLimitMessageMachineId] = useState<string>();
  const [recommendationPending, setRecommendationPending] = useState(false);
  const recommendationSubmitted = useRef(false);
  const { toast } = useToast();
  const router = useRouter();
  const formattedDate = dateFormatter.format(new Date(`${date}T12:00:00Z`));
  const slotSubmitLock = useRef(false);
  const focusedReservationMachineId = focusedReservation?.machineId;
  const focusedReservationStartTime = focusedReservation?.startTime;
  const focusedSlotKey =
    focusedReservationMachineId && focusedReservationStartTime
      ? `${focusedReservationMachineId}:${focusedReservationStartTime}`
      : undefined;

  useEffect(() => {
    if (!focusedReservationMachineId || !focusedSlotKey) return;
    setFilter("ALL");
    setLimitMessageMachineId(focusedReservationMachineId);
    setHighlightedSlotKey(focusedSlotKey);
  }, [focusedReservationMachineId, focusedSlotKey]);

  useEffect(() => {
    if (!highlightedSlotKey) return;
    const timer = window.setTimeout(
      () => setHighlightedSlotKey(undefined),
      2500,
    );
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`reservation-slot-${highlightedSlotKey}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [highlightedSlotKey]);

  useEffect(() => {
    if (resultMessage?.success) {
      toast({
        title: "Randevu oluşturuldu",
        description: resultMessage.success,
      });
    } else if (resultMessage?.error || dateError) {
      toast({
        title: "Randevu oluşturulamadı",
        description: resultMessage?.error ?? dateError,
        variant: "destructive",
      });
    }
  }, [dateError, resultMessage, toast]);

  const visibleMachines = machines.filter((machine) => {
    if (filter === "AVAILABLE") {
      return machine.slots.some((slot) => !slot.disabled);
    }
    return filter === "ALL" || machine.type === filter;
  });

  function handleSlotClick(machine: BookingMachine, slot: AvailabilitySlot) {
    if (activeReservationTypes.includes(machine.type)) {
      const existingReservation = activeUserReservations.find(
        (reservation) => reservation.machineType === machine.type,
      );
      if (existingReservation) {
        if (existingReservation.date !== date) {
          const query = new URLSearchParams({
            date: existingReservation.date,
            focus: existingReservation.id,
          });
          router.push(`/reservations?${query.toString()}`);
          return;
        }
        setFilter("ALL");
        setLimitMessageMachineId(existingReservation.machineId);
        setHighlightedSlotKey(
          `${existingReservation.machineId}:${existingReservation.startTime}`,
        );
      } else {
        setLimitMessageMachineId(machine.id);
        setHighlightedSlotKey(`${machine.id}:${slot.startTime.toISOString()}`);
      }
      return;
    }

    setLimitMessageMachineId(undefined);
    setSelected({ machine, slot });
  }

  function lockReservationSubmit(
    event: FormEvent<HTMLFormElement>,
    submitted: { current: boolean },
    setPending?: (pending: boolean) => void,
  ) {
    if (submitted.current) {
      event.preventDefault();
      return;
    }
    submitted.current = true;
    setPending?.(true);
  }

  return (
    <>
      <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-6">
          <h1 className="mt-2 text-3xl font-bold text-foreground">
            Randevu oluştur
          </h1>
          <p className="mt-2 text-muted-foreground">
            Çalışma saatleri 07:00–23:00 arasındadır. Her randevu{" "}
            {MACHINE_CYCLE.washMinutes} dakika yıkama ve{" "}
            {MACHINE_CYCLE.unloadMinutes} dakika boşaltma payından oluşur.
          </p>
        </header>

        <Card className="mb-6">
          <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
            <form
              action="/reservations"
              className="flex flex-wrap items-end gap-3"
              method="get"
            >
              <label className="text-sm font-medium">
                Randevu tarihi
                <input
                  className="mt-1 block min-h-11 w-full rounded-md border bg-background px-3 py-2"
                  defaultValue={date}
                  max={maxDate}
                  name="date"
                  min={minDate}
                  onChange={(event) =>
                    event.currentTarget.form?.requestSubmit()
                  }
                  required
                  type="date"
                />
              </label>
              <Button type="submit" variant="outline">
                Tarihi göster
              </Button>
            </form>

            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-medium">
                Makine filtresi
              </legend>
              <div
                aria-label="Makine türüne göre filtrele"
                className="flex flex-wrap gap-2"
                role="group"
              >
                {filters.map((option) => (
                  <Button
                    aria-pressed={filter === option.value}
                    key={option.value}
                    onClick={() => setFilter(option.value)}
                    size="sm"
                    type="button"
                    variant={filter === option.value ? "secondary" : "outline"}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </fieldset>
          </CardContent>
        </Card>

        {(resultMessage || dateError) && (
          <div
            className={`mb-6 rounded-lg border p-4 text-sm ${
              resultMessage?.error || dateError
                ? "border-destructive/50 bg-destructive/5 text-destructive"
                : "border-green-700/30 bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-100"
            }`}
            role={resultMessage?.error || dateError ? "alert" : "status"}
          >
            {resultMessage?.error || dateError || resultMessage?.success}
          </div>
        )}

        {recommendation && (
          <Card className="mb-8 border-primary/40 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Wind aria-hidden="true" className="h-5 w-5 text-primary" />
                Yıkama sonrası kurutma önerisi
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Yıkama bitişinizden sonra başlayabilecek en yakın boş saat:
              </p>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm font-medium">
                {recommendation.machine.name} · {recommendation.machine.code}
                {" — "}
                {timeFormatter.format(recommendation.slot.startTime)}–{" "}
                {timeFormatter.format(recommendation.slot.endTime)} ·{" "}
                {MACHINE_CYCLE.washMinutes} dk yıkama ·{" "}
                {MACHINE_CYCLE.unloadMinutes} dk boşaltma
              </p>
              <form
                action={createReservationAction}
                onSubmit={(event) =>
                  lockReservationSubmit(
                    event,
                    recommendationSubmitted,
                    setRecommendationPending,
                  )
                }
              >
                <input
                  name="machineId"
                  type="hidden"
                  value={recommendation.machine.id}
                />
                <input name="date" type="hidden" value={date} />
                <input
                  name="startTime"
                  type="hidden"
                  value={recommendation.slot.startTime.toISOString()}
                />
                <Button
                  className="w-full sm:w-auto"
                  disabled={recommendationPending}
                  type="submit"
                >
                  {recommendationPending && (
                    <LoaderCircle
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin"
                    />
                  )}
                  {recommendationPending
                    ? "Kurutma randevusu oluşturuluyor..."
                    : "Önerilen kurutmayı rezerve et"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <div
          aria-label="Saat dilimi durumları"
          className="mb-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground"
        >
          <span className="inline-flex items-center gap-2">
            <Check aria-hidden="true" className="h-4 w-4 text-primary" />
            Müsait — seçilebilir
          </span>
          <span className="inline-flex items-center gap-2">
            <CircleX aria-hidden="true" className="h-4 w-4" />
            Dolu — seçilemez
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="font-bold">
              —
            </span>
            Geçti — seçilemez
          </span>
        </div>

        <p className="mb-4 text-sm text-muted-foreground">
          Seçilen tarih:{" "}
          <span className="font-medium text-foreground">{formattedDate}</span>
        </p>

        {visibleMachines.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground" role="status">
            {filter === "AVAILABLE"
              ? "Bu tarihte uygun saati olan makine bulunmuyor."
              : "Bu türde aktif makine bulunmuyor."}
          </Card>
        ) : (
          <div className="space-y-8">
            {visibleMachines.map((machine) => (
              <section
                aria-labelledby={`machine-${machine.id}`}
                key={machine.id}
              >
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <CardTitle
                        className="flex items-center gap-2 text-xl"
                        id={`machine-${machine.id}`}
                      >
                        {machine.type === MachineType.WASHER ? (
                          <WashingMachine
                            aria-hidden="true"
                            className="h-5 w-5 text-primary"
                          />
                        ) : (
                          <Wind
                            aria-hidden="true"
                            className="h-5 w-5 text-primary"
                          />
                        )}
                        {machine.name} · {machine.code}
                      </CardTitle>
                      <MachineStatusBadge status={machine.status} />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {typeLabels[machine.type]} · {machine.capacityKg} kg ·{" "}
                      {MACHINE_CYCLE.washMinutes} dk yıkama +{" "}
                      {MACHINE_CYCLE.unloadMinutes} dk boşaltma
                    </p>
                  </CardHeader>
                  <CardContent>
                    {machine.status !== "ACTIVE" ? (
                      <p className="rounded-md border bg-muted/50 p-3 text-sm text-muted-foreground">
                        Bu makine şu anda randevuya kapalı.
                      </p>
                    ) : (
                      <>
                        {limitMessageMachineId === machine.id && (
                          <p
                            className="mb-3 rounded-md border border-amber-500/60 bg-amber-50 p-3 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100"
                            role="alert"
                          >
                            Bu makine türü için zaten aktif veya gelecek bir
                            randevunuz var. Mevcut randevunuz tamamlanana veya
                            iptal edilene kadar yeni randevu alamazsınız.
                          </p>
                        )}
                        <ul
                          aria-label={`${machine.name} saat dilimleri`}
                          className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                        >
                          {machine.slots.map((slot) => {
                            const slotStart = slot.startTime.toISOString();
                            const isMine = myReservations.some(
                              (reservation) =>
                                reservation.machineId === machine.id &&
                                reservation.startTime === slotStart,
                            );
                            const slotKey = `${machine.id}:${slotStart}`;
                            const isHighlighted =
                              highlightedSlotKey === slotKey;

                            return (
                              <li key={slotStart}>
                                <button
                                  id={`reservation-slot-${slotKey}`}
                                  aria-label={`${timeFormatter.format(slot.startTime)} - ${timeFormatter.format(slot.endTime)}, ${MACHINE_CYCLE.unloadMinutes} dk boşaltma, ${statusLabels[slot.status]}${isMine ? ", Benim randevum" : ""}`}
                                  className={`flex min-h-12 w-full flex-col items-center justify-center gap-0.5 rounded-md border px-1 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 ${
                                    isHighlighted
                                      ? "animate-pulse border-amber-500 bg-amber-100 text-amber-950 ring-2 ring-amber-400 dark:bg-amber-950 dark:text-amber-100"
                                      : slot.status === "AVAILABLE"
                                        ? "border-primary/50 bg-background text-foreground hover:bg-accent"
                                        : "border-border bg-muted text-muted-foreground"
                                  }`}
                                  disabled={slot.disabled}
                                  onClick={() => handleSlotClick(machine, slot)}
                                  type="button"
                                >
                                  <span className="inline-flex items-center gap-1">
                                    {getSlotStatusIcon(slot.status)}
                                    {timeFormatter.format(
                                      slot.startTime,
                                    )} - {timeFormatter.format(slot.endTime)} ·{" "}
                                    {MACHINE_CYCLE.unloadMinutes} dk boşaltma
                                  </span>
                                  <span>
                                    {statusLabels[slot.status]}
                                    {isMine && (
                                      <span className="ml-1 font-bold text-primary">
                                        · Ben
                                      </span>
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    )}
                  </CardContent>
                </Card>
              </section>
            ))}
          </div>
        )}
      </main>

      <Dialog
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
        open={Boolean(selected)}
      >
        {selected && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Randevuyu onayla</DialogTitle>
              <DialogDescription>
                Rezervasyon bilgilerini kontrol edip randevunuzu oluşturun.
              </DialogDescription>
            </DialogHeader>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-md bg-muted p-4 text-sm">
              <dt className="text-muted-foreground">Makine</dt>
              <dd className="font-medium">
                {selected.machine.name} · {selected.machine.code}
              </dd>
              <dt className="text-muted-foreground">Tür</dt>
              <dd>{typeLabels[selected.machine.type]}</dd>
              <dt className="text-muted-foreground">Tarih</dt>
              <dd>{formattedDate}</dd>
              <dt className="text-muted-foreground">Saat</dt>
              <dd>
                {timeFormatter.format(selected.slot.startTime)}–{" "}
                {timeFormatter.format(selected.slot.endTime)}
              </dd>
              <dt className="text-muted-foreground">Süre</dt>
              <dd>
                {MACHINE_CYCLE.washMinutes} dk yıkama +{" "}
                {MACHINE_CYCLE.unloadMinutes} dk boşaltma
              </dd>
            </dl>
            <MachineUsageGuide />
            <form
              action={createReservationAction}
              onSubmit={(event) => lockReservationSubmit(event, slotSubmitLock)}
            >
              <input
                name="machineId"
                type="hidden"
                value={selected.machine.id}
              />
              <input name="date" type="hidden" value={date} />
              <input
                name="startTime"
                type="hidden"
                value={selected.slot.startTime.toISOString()}
              />
              <DialogFooter>
                <Button
                  onClick={() => setSelected(undefined)}
                  type="button"
                  variant="outline"
                >
                  Geri dön
                </Button>
                <ReservationSubmitButton label="Randevuyu onayla" />
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
