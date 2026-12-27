"use client";

import { useActionState } from "react";

import {
  reviewUserStatusAction,
  type AccountActionState,
} from "@/app/actions/account-management";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const initialState: AccountActionState = {};

function ActionMessage({ state }: { state: AccountActionState }) {
  if (!state.error && !state.success) {
    return null;
  }

  return (
    <p
      className={`mt-2 text-sm ${state.error ? "text-destructive" : "text-green-700 dark:text-green-300"}`}
      role={state.error ? "alert" : "status"}
    >
      {state.error ?? state.success}
    </p>
  );
}

function UserDecisionForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(
    reviewUserStatusAction,
    initialState,
  );

  return (
    <form action={action} className="flex flex-wrap gap-2">
      <input name="userId" type="hidden" value={userId} />
      <Button disabled={pending} name="decision" type="submit" value="APPROVED">
        Onayla
      </Button>
      <Button
        disabled={pending}
        name="decision"
        type="submit"
        value="REJECTED"
        variant="outline"
      >
        Reddet
      </Button>
      <ActionMessage state={state} />
    </form>
  );
}

type AccountUser = {
  id: string;
  email: string;
  blockNumber: string;
  apartmentNumber: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
};

export function AccountApprovalManager({
  users,
}: {
  users: AccountUser[];
}) {
  const statusLabels = {
    PENDING: "Onay bekliyor",
    APPROVED: "Onaylandı",
    REJECTED: "Reddedildi",
  } as const;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hesaplar</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {users.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Bu filtrede kullanıcı yok.
          </p>
        ) : (
          users.map((user) => (
            <div
              className="flex flex-col justify-between gap-3 border-b pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-center"
              key={user.id}
            >
              <div className="text-sm">
                <p className="font-semibold">{user.email}</p>
                <p className="text-muted-foreground">
                  Blok {user.blockNumber} · Oda {user.apartmentNumber}
                </p>
                <p className="text-muted-foreground">
                  Durum: {statusLabels[user.status]}
                </p>
              </div>
              {user.status === "PENDING" && (
                <UserDecisionForm userId={user.id} />
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
