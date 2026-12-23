const failureMessages = {
  USER_NOT_FOUND: "Kullanıcı hesabı bulunamadı. Yeniden giriş yapın.",
  PENALTY_ACTIVE: "Aktif ceza kısıtınız bulunduğu için randevu alamazsınız.",
  MACHINE_NOT_AVAILABLE: "Bu makine şu anda randevuya uygun değil.",
  INVALID_SLOT:
    "Seçilen saat geçersiz, geçmişte veya çalışma saatleri dışında.",
  MACHINE_CONFLICT: "Bu makine seçilen saatte artık uygun değil.",
  WASHER_CONFLICT:
    "Aynı saat aralığında başka bir yıkama makinesi randevunuz bulunuyor.",
  WEEKLY_QUOTA: "Bu makine türü için haftalık randevu kotanız doldu.",
} as const;

const validationMessages = {
  "invalid-machine": "Makine seçimi geçersiz. Lütfen uygun bir makine seçin.",
  "invalid-date": "Randevu tarihi geçersiz. Lütfen geçerli bir tarih seçin.",
  "invalid-time": "Randevu saati geçersiz. Lütfen saati yeniden seçin.",
  "rate-limited":
    "Çok fazla işlem denemesi yapıldı. Lütfen daha sonra tekrar deneyin.",
} as const;

export function getReservationResultMessage(result: string | undefined) {
  if (result === "created") {
    return { success: "Randevunuz başarıyla oluşturuldu." };
  }

  if (result && Object.hasOwn(validationMessages, result)) {
    return {
      error: validationMessages[result as keyof typeof validationMessages],
    };
  }

  if (result && Object.hasOwn(failureMessages, result)) {
    return {
      error: failureMessages[result as keyof typeof failureMessages],
    };
  }

  return undefined;
}
