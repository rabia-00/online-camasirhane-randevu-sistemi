import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { MyReservations } from "@/app/my-reservations/my-reservations";
import { prisma } from "@/lib/prisma";

export default async function MyReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ result?: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const [params, reservations] = await Promise.all([
    searchParams,
    prisma.reservation.findMany({
      where: { userId: session.user.id },
      orderBy: { startTime: "asc" },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        status: true,
        checkInCode: true,
        checkedInAt: true,
        maintenanceNotice: true,
        machine: {
          select: { name: true, code: true, type: true, durationMinutes: true },
        },
      },
    }),
  ]);
  const now = new Date();
  const upcoming = [];
  const active = [];
  const past = [];

  for (const reservation of reservations) {
    if (reservation.status === "CONFIRMED" && reservation.startTime > now) {
      upcoming.push(reservation);
    } else if (
      reservation.status === "CONFIRMED" &&
      reservation.startTime <= now &&
      reservation.endTime > now
    ) {
      active.push(reservation);
    } else {
      past.push(reservation);
    }
  }

  const messages: Record<string, { error?: string; success?: string }> = {
    cancelled: {
      success: "Randevunuz iptal edildi ve haftalık kotanız iade edildi.",
    },
    "invalid-reservation": { error: "Randevu seçimi geçersiz." },
    "rate-limited": {
      error:
        "Çok fazla işlem denemesi yapıldı. Lütfen daha sonra tekrar deneyin.",
    },
    RESERVATION_NOT_FOUND: { error: "Randevu bulunamadı." },
    RESERVATION_NOT_CANCELLABLE: {
      error: "Bu randevu artık iptal edilemez.",
    },
    CANCELLATION_WINDOW_CLOSED: {
      error:
        "Randevuyu başlangıcına 30 dakikadan az kaldığı için iptal edemezsiniz.",
    },
    "invalid-check-in": { error: "Altı haneli onay kodunu kontrol edin." },
    RESERVATION_NOT_CHECK_INABLE: {
      error: "Bu randevu için check-in yapılamıyor.",
    },
    CHECK_IN_WINDOW_NOT_OPEN: {
      error: "Check-in, randevu başlangıç saatinde açılır.",
    },
    CHECK_IN_WINDOW_CLOSED: {
      error: "Check-in süresi doldu; bu randevu no-show olarak işaretlenecek.",
    },
    INVALID_CONFIRMATION_CODE: { error: "Onay kodu hatalı." },
    ALREADY_CHECKED_IN: { error: "Bu randevu için check-in zaten yapıldı." },
    "checked-in": { success: "Check-in tamamlandı. İyi yıkamalar!" },
  };

  return (
    <MyReservations
      active={active}
      message={params.result ? messages[params.result] : undefined}
      now={now}
      past={past}
      upcoming={upcoming}
    />
  );
}
