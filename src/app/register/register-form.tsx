"use client";

import Link from "next/link";
import { useActionState } from "react";

import { registerAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

type FormState = { error?: string };
const initialState: FormState = {};

export function RegisterForm() {
  const [state, action, isPending] = useActionState(
    registerAction,
    initialState,
  );

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block text-sm font-medium text-foreground">
        Ad soyad
        <input
          autoComplete="name"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          maxLength={100}
          name="fullName"
          required
        />
      </label>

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

      <label className="block text-sm font-medium text-foreground">
        Parola (en az 10 karakter)
        <input
          autoComplete="new-password"
          className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          name="password"
          required
          type="password"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-foreground">
          Blok
          <input
            autoComplete="address-line1"
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            maxLength={20}
            name="blockNumber"
            required
          />
        </label>
        <label className="block text-sm font-medium text-foreground">
          Daire numarası
          <input
            autoComplete="address-line2"
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            maxLength={20}
            name="apartmentNumber"
            required
          />
        </label>
      </div>

      {state.error && (
        <p aria-live="polite" className="text-sm text-red-700" role="alert">
          {state.error}
        </p>
      )}

      <Button
        className="w-full"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Kayıt oluşturuluyor..." : "Sakin hesabı oluştur"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Zaten hesabınız var mı?{" "}
        <Link
          className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/login"
        >
          Giriş yapın
        </Link>
      </p>
      <p className="text-center text-xs text-muted-foreground">
        Kayıtlar sakin rolüyle oluşturulur. Yönetici erişimi yalnızca yetkili
        hesaplara verilir.
      </p>
    </form>
  );
}
