"use client";

import Link from "next/link";
import { useActionState } from "react";

import { loginAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

type FormState = { error?: string };
const initialState: FormState = {};

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, action, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={action} className="mt-8 space-y-5">
      {callbackUrl && (
        <input name="callbackUrl" type="hidden" value={callbackUrl} />
      )}
      <label className="block text-sm font-medium text-foreground">
        E-posta
        <input
          autoComplete="email"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          name="email"
          required
          type="email"
        />
      </label>

      <label className="block text-sm font-medium text-foreground">
        Parola
        <input
          autoComplete="current-password"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          name="password"
          required
          type="password"
        />
      </label>
      <p className="-mt-3 text-right text-sm">
        <Link
          className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/forgot-password"
        >
          Şifremi unuttum
        </Link>
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-foreground">
          Blok
          <input
            autoComplete="address-line1"
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            name="blockNumber"
          />
        </label>
        <label className="block text-sm font-medium text-foreground">
          Daire numarası
          <input
            autoComplete="address-line2"
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            name="apartmentNumber"
          />
        </label>
      </div>
      <p className="-mt-3 text-xs text-muted-foreground">
        Sakin hesabıyla girişte kayıtlı blok ve daire numaranızı girin.
        Yönetici hesabı bu alanları boş bırakabilir.
      </p>

      {state.error && (
        <p aria-live="polite" className="text-sm text-red-700" role="alert">
          {state.error}
        </p>
      )}

      <Button className="w-full" disabled={isPending} type="submit">
        {isPending ? "Giriş yapılıyor..." : "Giriş yap"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Hesabınız yok mu?{" "}
        <Link
          className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/register"
        >
          Kayıt olun
        </Link>
      </p>
    </form>
  );
}
