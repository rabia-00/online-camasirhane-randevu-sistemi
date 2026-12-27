const failureMessages = {
  USER_NOT_FOUND: "Kullanıcı hesabı bulunamadı. Yeniden giriş yapın.",
  ACCOUNT_PENDING: "Hesabınız yurt yönetimi onayı bekliyor.",
  ACCOUNT_REJECTED:
    "Hesap başvurunuz reddedildi. Lütfen yurt yönetimiyle iletişime geçin.",
  ACCOUNT_UNAUTHORIZED:
    "Bu işlem için etkin ve onaylı yurt sakini hesabı gerekir.",
  PENALTY_ACTIVE: "Aktif ceza kısıtınız bulunduğu için randevu alamazsınız.",
  MACHINE_NOT_AVAILABLE: "Bu makine şu anda randevuya uygun değil.",
  INVALID_SLOT:
    "Seçilen saat geçersiz, geçmişte veya çalışma saatleri dışında.",
  DATE_OUT_OF_RANGE:
    "Randevu tarihi bugün ile en fazla 2 gün sonrası arasında olmalıdır.",
  MACHINE_CONFLICT: "Bu makine seçilen saatte artık uygun değil.",
  TYPE_RESERVATION_EXISTS:
    "Bu makine türü için aktif veya gelecek bir randevunuz var. Yeni randevu almadan önce mevcut randevunuzu tamamlayın veya iptal edin.",
  MONTHLY_QUOTA: "Bu makine türü için aylık 4 randevu hakkınız doldu.",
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
