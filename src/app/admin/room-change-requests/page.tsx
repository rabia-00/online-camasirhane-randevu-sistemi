import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { RoomChangeRequestManager } from "@/app/admin/room-change-requests/room-change-request-manager";
import { prisma } from "@/lib/prisma";

export default async function RoomChangeRequestsPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  const pendingRoomChanges = await prisma.roomChangeRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      oldBlock: true,
      oldRoom: true,
      newBlock: true,
      newRoom: true,
      user: { select: { email: true } },
    },
  });

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <header>
        <Link
          className="text-sm font-semibold text-primary hover:underline"
          href="/admin"
        >
          ← Yönetici paneline dön
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-foreground">
          Oda değişikliği talepleri
        </h1>
      </header>
      <RoomChangeRequestManager pendingRoomChanges={pendingRoomChanges} />
    </main>
  );
}
