import Link from "next/link";

import { Card } from "@/components/ui/card";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted px-4 py-12">
      <Card className="w-full max-w-lg p-6 sm:p-9">
        <Link
          className="text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          href="/"
        >
          ← Ana sayfa
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-foreground">
          Kayıt oluştur
        </h1>
        <p className="mt-2 text-muted-foreground">
          Hesap oluşturmak için daire ve iletişim bilgilerinizi girin.
        </p>
        <RegisterForm />
      </Card>
    </main>
  );
}
