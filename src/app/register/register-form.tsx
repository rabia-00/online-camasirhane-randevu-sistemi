"use client";

import Link from "next/link";
import { useActionState } from "react";

import { registerAction } from "@/app/actions/auth";

type FormState = { error?: string };
const initialState: FormState = {};

export function RegisterForm() {
  const [state, action, isPending] = useActionState(
    registerAction,
    initialState,
  );

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block text-sm font-medium text-slate-700">
        Ad soyad
        <input
          autoComplete="name"
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
          maxLength={100}
          name="fullName"
          required
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        E-posta
        <input
          autoComplete="email"
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
          maxLength={254}
          name="email"
          required
          type="email"
        />
      </label>

      <label className="block text-sm font-medium text-slate-700">
        Parola (en az 10 karakter)
        <input
          autoComplete="new-password"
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
            maxLength={20}
            name="blockNumber"
            required
          />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Daire numarası
          <input
            autoComplete="address-line2"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-950 outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-100"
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

      <button
        className="w-full rounded-lg bg-sky-700 px-4 py-3 font-semibold text-white hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Kayıt oluşturuluyor..." : "Sakin hesabı oluştur"}
      </button>

      <p className="text-center text-sm text-slate-600">
        Zaten hesabınız var mı?{" "}
        <Link
          className="font-semibold text-sky-800 hover:underline"
          href="/login"
        >
          Giriş yapın
        </Link>
      </p>
      <p className="text-center text-xs text-slate-500">
        Kayıtlar sakin rolüyle oluşturulur. Yönetici erişimi yalnızca yetkili
        hesaplara verilir.
      </p>
    </form>
  );
}
