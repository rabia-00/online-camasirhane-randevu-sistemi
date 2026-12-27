import Link from "next/link";

import { Card } from "@/components/ui/card";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata = {
  referrer: "no-referrer",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-12">
      <Card className="w-full max-w-lg p-6 sm:p-9">
        <Link
          className="text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/login"
        >
          ← Giriş yap
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-foreground">
          Yeni parola belirle
        </h1>
        <p className="mt-2 text-muted-foreground">
          Hesabınız için yeni bir parola oluşturun.
        </p>
        <ResetPasswordForm token={token ?? null} />
      </Card>
    </main>
  );
}
