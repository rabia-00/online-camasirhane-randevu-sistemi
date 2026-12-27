import Link from "next/link";

import { Card } from "@/components/ui/card";
import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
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
          Şifremi unuttum
        </h1>
        <p className="mt-2 text-muted-foreground">
          Hesabınıza bağlı e-posta adresini girin. Şifrenizi yenilemeniz için
          bir bağlantı gönderelim.
        </p>
        <ForgotPasswordForm />
      </Card>
    </main>
  );
}
