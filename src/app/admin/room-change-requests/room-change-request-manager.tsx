"use client";

import { useActionState } from "react";

import {
  reviewRoomChangeRequestAction,
  type AccountActionState,
} from "@/app/actions/account-management";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type PendingRoomChange = {
  id: string;
  user: { email: string };
  oldBlock: string;
  oldRoom: string;
  newBlock: string;
  newRoom: string;
};

function RoomDecisionForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState<AccountActionState, FormData>(
    reviewRoomChangeRequestAction,
    {},
  );

  return (
    <form action={action} className="flex flex-wrap gap-2">
      <input name="requestId" type="hidden" value={requestId} />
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
      {(state.error || state.success) && (
        <p
          className={`mt-2 text-sm ${state.error ? "text-destructive" : "text-green-700 dark:text-green-300"}`}
          role={state.error ? "alert" : "status"}
        >
          {state.error ?? state.success}
        </p>
      )}
    </form>
  );
}

export function RoomChangeRequestManager({
  pendingRoomChanges,
}: {
  pendingRoomChanges: PendingRoomChange[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Bekleyen oda değişikliği talepleri</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {pendingRoomChanges.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Henüz bekleyen bir oda değişikliği talebi yoktur.
          </p>
        ) : (
          pendingRoomChanges.map((request) => (
            <div
              className="flex flex-col justify-between gap-3 border-b pb-4 last:border-0 last:pb-0 sm:flex-row sm:items-center"
              key={request.id}
            >
              <div className="text-sm">
                <p className="font-semibold">{request.user.email}</p>
                <p className="text-muted-foreground">
                  {request.oldBlock} / {request.oldRoom} → {request.newBlock} /{" "}
                  {request.newRoom}
                </p>
              </div>
              <RoomDecisionForm requestId={request.id} />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
