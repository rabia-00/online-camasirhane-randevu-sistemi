import { Card } from "@/components/ui/card";
import type { UserStatus } from "@prisma/client";

export function AccountStatusNotice({ status }: { status: UserStatus }) {
  const message =
    status === "PENDING"
      ? "Hesabınız yurt yönetimi onayı bekliyor."
      : "Hesap başvurunuz reddedildi. Lütfen yurt yönetimiyle iletişime geçin.";

  return (
    <Card
      className="border-amber-700/40 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950 dark:text-amber-100"
      role="status"
    >
      {message}
    </Card>
  );
}
