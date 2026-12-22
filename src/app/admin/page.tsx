import { redirect } from "next/navigation";

import { auth } from "@/auth";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-12">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <p className="text-sm font-semibold text-sky-800">Yönetici alanı</p>
        <h1 className="mt-3 text-3xl font-bold text-slate-950">
          Yönetici erişimi doğrulandı
        </h1>
        <p className="mt-3 text-slate-600">
          Bu alan yalnızca ADMIN rolüne sahip hesaplara açıktır.
        </p>
      </section>
    </main>
  );
}
