import Link from "next/link";
import { redirect } from "next/navigation";

import { AccountApprovalManager } from "@/app/admin/account-approval-manager";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

type UserStatus = "PENDING" | "APPROVED" | "REJECTED";

const statusOptions: { value: UserStatus | "ALL"; label: string }[] = [
  { value: "PENDING", label: "Onay bekleyenler" },
  { value: "APPROVED", label: "Onaylananlar" },
  { value: "REJECTED", label: "Reddedilenler" },
  { value: "ALL", label: "Tüm hesaplar" },
];

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/dashboard?error=forbidden");
  }

  const params = await searchParams;
  const selectedStatus =
    statusOptions.find((option) => option.value === params.status)?.value ??
    "ALL";
  const users = await prisma.user.findMany({
    where: selectedStatus === "ALL" ? undefined : { status: selectedStatus },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      email: true,
      blockNumber: true,
      apartmentNumber: true,
      status: true,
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
          Hesap yönetimi
        </h1>
      </header>
      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm font-medium">
          Onay durumu
          <select
            className="mt-1 block min-h-11 rounded-md border bg-background px-3 py-2"
            defaultValue={selectedStatus}
            name="status"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button
          className="min-h-11 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          type="submit"
        >
          Filtrele
        </button>
      </form>
      <AccountApprovalManager users={users} />
    </main>
  );
}
