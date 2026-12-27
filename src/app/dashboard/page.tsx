import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { logoutAction } from "@/app/actions/auth";
import { AccountStatusNotice } from "@/components/account-status-notice";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RoomChangeRequestForm } from "@/app/dashboard/room-change-request-form";
import { RoomChangeRequestManager } from "@/app/admin/room-change-requests/room-change-request-manager";
import { prisma } from "@/lib/prisma";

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
  const [user, pendingRoomChanges] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        status: true,
        blockNumber: true,
        apartmentNumber: true,
        roomChangeRequests: {
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { newBlock: true, newRoom: true },
        },
      },
    }),
    session.user.role === "ADMIN"
      ? prisma.roomChangeRequest.findMany({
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
        })
      : Promise.resolve([]),
  ]);

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 py-12">
      <Card className="p-6 sm:p-9">
        <h1 className="mt-3 text-3xl font-bold text-foreground">
          Hoş geldiniz, {session.user.name}
        </h1>
        <p className="mt-3 text-muted-foreground">{session.user.email}</p>
        <p className="mt-1 text-muted-foreground">Rol: {session.user.role}</p>
        {user &&
          session.user.role !== "ADMIN" &&
          user.status !== "APPROVED" && (
          <div className="mt-5">
            <AccountStatusNotice status={user.status} />
          </div>
        )}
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
        {session.user.role === "ADMIN" && (
          <div className="mt-6">
            <RoomChangeRequestManager pendingRoomChanges={pendingRoomChanges} />
          </div>
        )}
        {session.user.role === "RESIDENT" && user?.status === "APPROVED" && (
          <RoomChangeRequestForm
            apartmentNumber={user.apartmentNumber}
            blockNumber={user.blockNumber}
            pendingDestination={
              user.roomChangeRequests[0]
                ? {
                    block: user.roomChangeRequests[0].newBlock,
                    room: user.roomChangeRequests[0].newRoom,
                  }
                : undefined
            }
          />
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
