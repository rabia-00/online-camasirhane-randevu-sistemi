import Link from "next/link";

import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; registered?: string }>;
}) {
  const { callbackUrl, registered } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <Link
          className="text-sm font-semibold text-sky-800 hover:underline"
          href="/"
        >
          ← Ana sayfa
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-slate-950">Giriş yap</h1>
        <p className="mt-2 text-slate-600">
          Hesabınıza erişmek için kayıtlı bilgilerinizi girin.
        </p>
        {registered === "1" && (
          <p className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-800">
            Kaydınız tamamlandı. Şimdi giriş yapabilirsiniz.
          </p>
        )}
        <LoginForm callbackUrl={callbackUrl} />
      </section>
    </main>
  );
}
