import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { Card } from "@/components/ui/card";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-12">
      <Card className="p-6 sm:p-9">
        <p className="text-sm font-semibold text-primary">Yönetici alanı</p>
        <h1 className="mt-3 text-3xl font-bold text-foreground">
          Yönetici erişimi doğrulandı
        </h1>
        <p className="mt-3 text-muted-foreground">
          Bu alan yalnızca ADMIN rolüne sahip hesaplara açıktır.
        </p>
      </Card>
    </main>
  );
}
