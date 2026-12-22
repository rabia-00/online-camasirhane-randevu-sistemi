import Link from "next/link";

import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <Link
          className="text-sm font-semibold text-sky-800 hover:underline"
          href="/"
        >
          ← Ana sayfa
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-slate-950">Sakin kaydı</h1>
        <p className="mt-2 text-slate-600">
          Hesap oluşturmak için daire ve iletişim bilgilerinizi girin.
        </p>
        <RegisterForm />
      </section>
    </main>
  );
}
