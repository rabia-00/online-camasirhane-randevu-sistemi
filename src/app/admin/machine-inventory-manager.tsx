"use client";

import { useActionState, useRef } from "react";

import {
  createMachineAction,
  deleteMachineAction,
  updateMachineAction,
} from "@/app/actions/machines";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { MachineActionState } from "@/lib/machine-schemas";

type Machine = {
  id: string;
  code: string;
  name: string;
  type: "WASHER" | "DRYER";
  capacityKg: number;
  durationMinutes: number;
  status: "ACTIVE" | "MAINTENANCE" | "OUT_OF_ORDER";
};

const initialState: MachineActionState = {};

const inputClassName =
  "mt-1 min-h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function ActionMessage({ state }: { state: MachineActionState }) {
  if (state.error) {
    return (
      <p className="text-sm font-medium text-destructive" role="alert">
        {state.error}
      </p>
    );
  }

  if (state.success) {
    return (
      <p
        className="text-sm font-medium text-green-800 dark:text-green-300"
        role="status"
      >
        {state.success}
      </p>
    );
  }

  return null;
}

function MachineDetailsFields({ machine }: { machine?: Machine }) {
  return (
    <>
      <label className="text-sm font-medium">
        Makine kodu
        <input
          autoComplete="off"
          className={inputClassName}
          defaultValue={machine?.code}
          maxLength={30}
          name="code"
          required
        />
      </label>
      <label className="text-sm font-medium">
        Makine adı
        <input
          className={inputClassName}
          defaultValue={machine?.name}
          maxLength={100}
          name="name"
          required
        />
      </label>
      <label className="text-sm font-medium">
        Makine türü
        <select
          className={inputClassName}
          defaultValue={machine?.type ?? "WASHER"}
          name="type"
        >
          <option value="WASHER">Yıkama makinesi</option>
          <option value="DRYER">Kurutma makinesi</option>
        </select>
      </label>
      <label className="text-sm font-medium">
        Kapasite (kg)
        <input
          className={inputClassName}
          defaultValue={machine?.capacityKg ?? 8}
          max={30}
          min={1}
          name="capacityKg"
          required
          type="number"
        />
      </label>
      <label className="text-sm font-medium">
        Program süresi (dakika)
        <input
          className={inputClassName}
          defaultValue={machine?.durationMinutes ?? 60}
          max={480}
          min={1}
          name="durationMinutes"
          required
          type="number"
        />
      </label>
    </>
  );
}

export function CreateMachineForm() {
  const [state, action, pending] = useActionState(
    createMachineAction,
    initialState,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Yeni makine ekle</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="grid gap-4 sm:grid-cols-2">
          <MachineDetailsFields />
          <div className="flex flex-col justify-end gap-3 sm:col-span-2">
            <ActionMessage state={state} />
            <Button
              className="w-full sm:w-fit"
              disabled={pending}
              type="submit"
            >
              {pending ? "Ekleniyor…" : "Makine ekle"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function MachineEditor({ machine }: { machine: Machine }) {
  const [state, action, pending] = useActionState(
    updateMachineAction,
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);

  function prepareMaintenanceDates() {
    const form = formRef.current;
    if (!form) {
      return;
    }

    for (const field of ["maintenanceStart", "maintenanceEnd"]) {
      const localInput = form.querySelector<HTMLInputElement>(
        `input[name="${field}Local"]`,
      );
      const isoInput = form.querySelector<HTMLInputElement>(
        `input[name="${field}"]`,
      );

      if (localInput && isoInput) {
        const date = localInput.value ? new Date(localInput.value) : null;
        isoInput.value =
          date && !Number.isNaN(date.getTime()) ? date.toISOString() : "";
      }
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">{machine.name}</CardTitle>
        <p className="text-sm text-muted-foreground">{machine.code}</p>
      </CardHeader>
      <CardContent>
        <form
          action={action}
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={prepareMaintenanceDates}
          ref={formRef}
        >
          <input name="id" type="hidden" value={machine.id} />
          <input name="maintenanceStart" type="hidden" />
          <input name="maintenanceEnd" type="hidden" />
          <MachineDetailsFields machine={machine} />
          <label className="text-sm font-medium sm:col-span-2">
            Makine durumu
            <select
              className={inputClassName}
              defaultValue={machine.status}
              name="status"
            >
              <option value="ACTIVE">Kullanıma açık</option>
              <option value="MAINTENANCE">Bakımda</option>
              <option value="OUT_OF_ORDER">Arızalı</option>
            </select>
          </label>
          <fieldset className="grid gap-4 rounded-lg border p-4 sm:col-span-2 sm:grid-cols-2">
            <legend className="px-1 text-sm font-medium">
              Bakım aralığı (bakım durumu için gerekli)
            </legend>
            <label className="text-sm font-medium">
              Başlangıç
              <input
                className={inputClassName}
                name="maintenanceStartLocal"
                type="datetime-local"
              />
            </label>
            <label className="text-sm font-medium">
              Bitiş
              <input
                className={inputClassName}
                name="maintenanceEndLocal"
                type="datetime-local"
              />
            </label>
          </fieldset>
          <div className="flex flex-col gap-3 sm:col-span-2">
            <ActionMessage state={state} />
            {state.reservations && state.reservations.length > 0 && (
              <section
                aria-label="Bakım aralığındaki aktif randevular"
                className="rounded-lg border border-amber-700 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100"
                role="alert"
              >
                <h3 className="font-semibold">
                  Bakım aralığında {state.reservations.length} aktif randevu
                  bulundu
                </h3>
                <ul className="mt-2 list-inside list-disc space-y-1">
                  {state.reservations.map((reservation) => (
                    <li key={reservation.id}>
                      {reservation.userName}:{" "}
                      {new Intl.DateTimeFormat("tr-TR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      }).format(new Date(reservation.startTime))}
                      {" – "}
                      {new Intl.DateTimeFormat("tr-TR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      }).format(new Date(reservation.endTime))}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <Button
              className="w-full sm:w-fit"
              disabled={pending}
              type="submit"
            >
              {pending ? "Kaydediliyor…" : "Değişiklikleri kaydet"}
            </Button>
          </div>
        </form>

        <DeleteMachineForm machineId={machine.id} machineName={machine.name} />
      </CardContent>
    </Card>
  );
}

function DeleteMachineForm({
  machineId,
  machineName,
}: {
  machineId: string;
  machineName: string;
}) {
  const [state, action, pending] = useActionState(
    deleteMachineAction,
    initialState,
  );

  return (
    <form
      action={action}
      className="mt-4 flex flex-col items-start gap-3 border-t pt-4"
      onSubmit={(event) => {
        if (!window.confirm(`"${machineName}" makinesi silinsin mi?`)) {
          event.preventDefault();
        }
      }}
    >
      <input name="id" type="hidden" value={machineId} />
      <ActionMessage state={state} />
      <Button disabled={pending} type="submit" variant="destructive">
        {pending ? "Siliniyor…" : "Makineyi sil"}
      </Button>
    </form>
  );
}

export function MachineInventoryManager({ machines }: { machines: Machine[] }) {
  return (
    <div className="space-y-6">
      <CreateMachineForm />
      <section aria-labelledby="inventory-title" className="space-y-4">
        <h2 className="text-2xl font-bold" id="inventory-title">
          Envanterdeki makineler ({machines.length})
        </h2>
        {machines.length === 0 ? (
          <Card className="p-6 text-sm text-muted-foreground">
            Henüz makine eklenmemiş. Yeni makine formunu kullanarak başlayın.
          </Card>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {machines.map((machine) => (
              <li key={machine.id}>
                <MachineEditor machine={machine} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
