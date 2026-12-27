"use client";

import { useActionState } from "react";

import {
  createMachineAction,
  deleteMachineAction,
  updateMachineAction,
} from "@/app/actions/machines";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MachineStatusBadge } from "@/components/machine-status-badge";
import { MACHINE_CYCLE } from "@/lib/machine-cycle";
import type { MachineActionState } from "@/lib/machine-schemas";

type Machine = {
  id: string;
  code: string;
  name: string;
  type: "WASHER" | "DRYER";
  capacityKg: number;
  status: "ACTIVE" | "MAINTENANCE" | "OUT_OF_ORDER" | "OUT_OF_SERVICE";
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
          <p className="text-sm text-muted-foreground sm:col-span-2">
            Standart program: {MACHINE_CYCLE.washMinutes} dk yıkama +{" "}
            {MACHINE_CYCLE.unloadMinutes} dk boşaltma.
          </p>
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
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="text-xl">{machine.name}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">{machine.code}</p>
          </div>
          <MachineStatusBadge status={machine.status} />
        </div>
      </CardHeader>
      <CardContent>
        <form action={action} className="grid gap-4 sm:grid-cols-2">
          <input name="id" type="hidden" value={machine.id} />
          <MachineDetailsFields machine={machine} />
          <p className="text-sm text-muted-foreground sm:col-span-2">
            Standart program: {MACHINE_CYCLE.washMinutes} dk yıkama +{" "}
            {MACHINE_CYCLE.unloadMinutes} dk boşaltma.
          </p>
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
              <option value="OUT_OF_SERVICE">Arıza bildirildi</option>
            </select>
          </label>
          <div className="flex flex-col gap-3 sm:col-span-2">
            <ActionMessage state={state} />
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
