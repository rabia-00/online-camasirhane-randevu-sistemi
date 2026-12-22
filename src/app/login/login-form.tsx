"use client";

import Link from "next/link";
import { useActionState } from "react";

import { loginAction } from "@/app/actions/auth";

type FormState = { error?: string };
const initialState: FormState = {};

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, action, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={action} className="mt-8 space-y-5">
      {callbackUrl && (
        <input name="callbackUrl" type="hidden" value={callbackUrl} />
      )}
      <label className="block text-sm font-medium text-slate-700">
        E-posta
        <input
          autoComplete="email"
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
          name="email"
          required
          type="email"
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Parola
        <input
          autoComplete="current-password"
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
          name="password"
          required
          type="password"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Blok
          <input
            autoComplete="address-line1"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
            name="blockNumber"
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Daire numarası
          <input
            autoComplete="address-line2"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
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

      <button
        className="w-full rounded-lg bg-sky-700 px-4 py-3 font-semibold text-white hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Giriş yapılıyor..." : "Giriş yap"}
      </button>

      <p className="text-center text-sm text-slate-600">
        Hesabınız yok mu?{" "}
        <Link
          className="font-semibold text-sky-800 hover:underline"
          href="/register"
        >
          Kayıt olun
        </Link>
      </p>
    </form>
  );
}
