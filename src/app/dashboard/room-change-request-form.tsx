"use client";

import { useActionState } from "react";

import {
  submitRoomChangeRequestAction,
  type AccountActionState,
} from "@/app/actions/account-management";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const initialState: AccountActionState = {};

export function RoomChangeRequestForm({
  blockNumber,
  apartmentNumber,
  pendingDestination,
}: {
  blockNumber: string;
  apartmentNumber: string;
  pendingDestination?: { block: string; room: string };
}) {
  const [state, action, pending] = useActionState(
    submitRoomChangeRequestAction,
    initialState,
  );

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle className="text-lg">Oda değişikliği talebi</CardTitle>
        <p className="text-sm text-muted-foreground">
          Mevcut odanız: {blockNumber} / {apartmentNumber}. Talep yönetim onayı
          sonrası uygulanır.
        </p>
      </CardHeader>
      <CardContent>
        {pendingDestination ? (
          <p className="text-sm text-muted-foreground" role="status">
            Bekleyen talep: {pendingDestination.block} /{" "}
            {pendingDestination.room}
          </p>
        ) : (
          <form action={action} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium">
                Yeni blok
                <input
                  autoComplete="address-line1"
                  className="mt-1 block min-h-11 w-full rounded-md border bg-background px-3 py-2"
                  maxLength={20}
                  name="blockNumber"
                  required
                />
              </label>
              <label className="text-sm font-medium">
                Yeni oda numarası
                <input
                  autoComplete="address-line2"
                  className="mt-1 block min-h-11 w-full rounded-md border bg-background px-3 py-2"
                  maxLength={20}
                  name="apartmentNumber"
                  required
                />
              </label>
            </div>
            {state.error && (
              <p className="text-sm text-destructive" role="alert">
                {state.error}
              </p>
            )}
            {state.success && (
              <p className="text-sm text-green-700" role="status">
                {state.success}
              </p>
            )}
            <Button disabled={pending} type="submit">
              {pending ? "Talep gönderiliyor..." : "Talep gönder"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
