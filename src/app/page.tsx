import Link from "next/link";
import { WashingMachine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <Card className="w-full max-w-xl p-8 text-center">
        <WashingMachine
          aria-hidden="true"
          className="mx-auto h-10 w-10 text-primary"
        />
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700">
          Çamaşırhane Randevu Sistemi
        </p>
        <h1 className="mt-4 text-3xl font-bold text-foreground sm:text-4xl">
          Çamaşırhaneyi planla, sıranı kaybetme
        </h1>
        <p className="mt-4 text-muted-foreground">
          Makinelerin uygun saatlerini gör, randevunu al ve yıkama süresini
          verimli kullan.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/login">Giriş yap</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/register">Sakin kaydı oluştur</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
