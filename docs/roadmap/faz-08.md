# Faz 8: Tek Tıkla Randevu Takvimi ve Rezervasyon Arayüzü (`faz-8.md`)

> Bu dosya yalnızca Faz 8 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Tarih seçici ve makine filtreleri (Tümü / Yıkama / Kurutma / Sadece Müsaitler) içeren ana randevu ekranını oluştur.
- [x] Zaman dilimlerini erişilebilir görsel ızgara (slot grid) olarak sun ve seçilen slot için özet onay penceresi (Modal) ekle.
- [x] Kullanıcı en fazla 3 tıklamayla randevusunu tamamlayacak şekilde akışı optimize et ve çift tıklama koruması ekle.
- [x] Yıkama randevusu onaylandığında hemen ardından uygun kurutma makinesi öneren akıllı UX kısayolunu geliştir.
- [x] Masaüstü ve mobil ekran boyutlarında rezervasyon akışını yerel ortamda test et.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Tamamlanma özeti

- Tarih ve makine filtreleri, erişilebilir durum etiketli saat ızgarası ve seçili randevu onay penceresi eklendi.
- Çift gönderim koruması, bekleme durumu ve toast bildirimi sağlandı; yıkama bitişinden sonraki ilk uygun ve kotaya uygun kurutma saati tek tıkla rezerve edilebilir.
- Masaüstünde filtreler, seçim ve onay akışı; 360px, 390px ve 430px mobil genişliklerinde taşma ve onay penceresi yerel tarayıcıda doğrulandı. Yıkama ve önerilen kurutma rezervasyonları uçtan uca çalıştırıldı; geçici test hesabı ve iki test randevusu temizlendi.
- Doğrulamalar: `npm run lint`, `npm test` (12 test), `npm run test:integration` (4 test), `npm run build` ve TypeScript tip kontrolü.
- Yerel `.env` içinde `AUTH_SECRET` bulunmadığı için yalnızca test sunucusuna geçici bir secret verildi; `.env` değiştirilmedi.

### Değişen dosyalar

- `src/app/reservations/reservation-booking.tsx` — rezervasyon arayüzü, filtre, slot ızgarası, onay penceresi, toast ve kurutma kısayolu.
- `src/app/reservations/page.tsx` — günlük uygunluk verisi ve sahipliği/kotası doğrulanmış kurutma önerisi.
- `src/app/actions/reservations.ts` — başarılı rezervasyon kimliğinin öneri akışına aktarılması.
- `src/lib/availability.ts` — ilk uygun sonraki slotu seçen ortak yardımcı.
- `src/lib/availability.test.ts` — öneri sıralaması ve uygun olmayan slotlar için testler.
- `docs/roadmap/faz-08.md` — tamamlanma kutuları ve faz özeti.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
