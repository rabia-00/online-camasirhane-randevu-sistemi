"use client";

import Link from "next/link";
import { useActionState } from "react";

import { resetPasswordAction } from "@/app/actions/password-reset";
import { Button } from "@/components/ui/button";

type FormState = { error?: string; message?: string };
const initialState: FormState = {};

export function ResetPasswordForm({ token }: { token: string | null }) {
  const [state, action, isPending] = useActionState(
    resetPasswordAction,
    initialState,
  );

  if (!token) {
    return (
      <div className="mt-6 space-y-4">
        <p className="text-sm text-red-700" role="alert">
          Şifre sıfırlama bağlantısı eksik veya geçersiz.
        </p>
        <Link
          className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/forgot-password"
        >
          Yeni bağlantı isteyin
        </Link>
      </div>
    );
  }

  if (state.message) {
    return (
      <div className="mt-6 space-y-4">
        <p
          aria-live="polite"
          className="rounded-lg border border-green-700 bg-green-50 p-3 text-sm text-green-900 dark:border-green-400 dark:bg-green-950 dark:text-green-100"
          role="status"
        >
          {state.message}
        </p>
        <Link
          className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/login"
        >
          Giriş yap
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="mt-8 space-y-5">
      <input name="token" type="hidden" value={token} />
      <label className="block text-sm font-medium text-foreground">
        Yeni parola (en az 4 karakter)
        <input
          autoComplete="new-password"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          minLength={4}
          name="password"
          required
          type="password"
        />
      </label>
      <label className="block text-sm font-medium text-foreground">
        Yeni parolayı tekrar girin
        <input
          autoComplete="new-password"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          minLength={4}
          name="confirmPassword"
          required
          type="password"
        />
      </label>

      {state.error && (
        <p aria-live="polite" className="text-sm text-red-700" role="alert">
          {state.error}
        </p>
      )}

      <Button className="w-full" disabled={isPending} type="submit">
        {isPending ? "Parola güncelleniyor..." : "Yeni parola belirle"}
      </Button>
    </form>
  );
}
