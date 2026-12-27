import Link from "next/link";

import { Card } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; registered?: string }>;
}) {
  const { callbackUrl, registered } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-12">
      <Card className="w-full max-w-lg p-6 sm:p-9">
        <Link
          className="text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/"
        >
          ← Ana sayfa
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-foreground">Giriş yap</h1>
        <p className="mt-2 text-muted-foreground">
          Hesabınıza erişmek için kayıtlı bilgilerinizi girin.
        </p>
        {registered === "1" && (
          <p className="mt-5 rounded-lg border border-green-700 bg-green-50 p-3 text-sm text-green-900 dark:border-green-400 dark:bg-green-950 dark:text-green-100">
            Kaydınız tamamlandı. Hesabınız yurt yönetimi onayına alındı; onay
            beklerken giriş yapabilirsiniz.
          </p>
        )}
        <LoginForm callbackUrl={callbackUrl} />
      </Card>
    </main>
  );
}
