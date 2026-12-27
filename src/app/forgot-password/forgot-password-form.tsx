"use client";

import { useActionState } from "react";

import { requestPasswordResetAction } from "@/app/actions/password-reset";
import { Button } from "@/components/ui/button";

type FormState = { error?: string; message?: string };
const initialState: FormState = {};

export function ForgotPasswordForm() {
  const [state, action, isPending] = useActionState(
    requestPasswordResetAction,
    initialState,
  );

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block text-sm font-medium text-foreground">
        E-posta
        <input
          autoComplete="email"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          maxLength={254}
          name="email"
          required
          type="email"
        />
      </label>

      {state.error && (
        <p aria-live="polite" className="text-sm text-red-700" role="alert">
          {state.error}
        </p>
      )}
      {state.message && (
        <p
          aria-live="polite"
          className="rounded-lg border border-green-700 bg-green-50 p-3 text-sm text-green-900 dark:border-green-400 dark:bg-green-950 dark:text-green-100"
          role="status"
        >
          {state.message}
        </p>
      )}

      <Button className="w-full" disabled={isPending} type="submit">
        {isPending ? "E-posta gönderiliyor..." : "Sıfırlama bağlantısı gönder"}
      </Button>
    </form>
  );
}
