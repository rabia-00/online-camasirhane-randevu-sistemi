import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { logoutAction } from "@/app/actions/auth";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const { error } = await searchParams;

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-12">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-semibold text-sky-800">Sakin paneli</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-950">
          Hoş geldiniz, {session.user.name}
        </h1>
        <p className="mt-3 text-slate-600">{session.user.email}</p>
        <p className="mt-1 text-slate-600">Rol: {session.user.role}</p>
        {error === "forbidden" && (
          <p className="mt-5 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            Bu sayfaya erişmek için yönetici yetkisi gerekir.
          </p>
        )}
        {session.user.role === "ADMIN" && (
          <Link
            className="mt-6 inline-block font-semibold text-sky-800 hover:underline"
            href="/admin"
          >
            Yönetici paneline git
          </Link>
        )}
        <form action={logoutAction} className="mt-8">
          <button
            className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            type="submit"
          >
            Çıkış yap
          </button>
        </form>
      </section>
    </main>
  );
}
