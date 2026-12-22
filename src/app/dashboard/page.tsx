import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { logoutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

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
      <Card className="p-6 sm:p-9">
        <p className="text-sm font-semibold text-primary">Sakin paneli</p>
        <h1 className="mt-3 text-3xl font-bold text-foreground">
          Hoş geldiniz, {session.user.name}
        </h1>
        <p className="mt-3 text-muted-foreground">{session.user.email}</p>
        <p className="mt-1 text-muted-foreground">Rol: {session.user.role}</p>
        {error === "forbidden" && (
          <p className="mt-5 rounded-lg border border-amber-700 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100">
            Bu sayfaya erişmek için yönetici yetkisi gerekir.
          </p>
        )}
        {session.user.role === "ADMIN" && (
          <Link
            className="mt-6 inline-block font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            href="/admin"
          >
            Yönetici paneline git
          </Link>
        )}
        <form action={logoutAction} className="mt-8">
          <Button type="submit" variant="outline">
            Çıkış yap
          </Button>
        </form>
      </Card>
    </main>
  );
}
