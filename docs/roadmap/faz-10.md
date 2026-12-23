# Faz 10: Makine Başı Check-in (Onay Kodu) ve No-Show Sistemi (`faz-10.md`)

> Bu dosya yalnızca Faz 10 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Her randevu için benzersiz 6 haneli onay kodu üret ve "Randevuyu Başlat (Check-in)" doğrulama akışını oluştur.
- [x] Randevu başlangıç saatinden itibaren 15 dakika içinde check-in yapılmayan randevuları otomatik `NO_SHOW` olarak işaretleyen servisi yaz.
- [x] `NO_SHOW` durumuna düşen zaman dilimini otomatik olarak diğer sakinlerin rezervasyonuna aç.
- [x] Son 30 günde 2 kez randevusuna gelmeyen kullanıcıya otomatik 7 günlük geçici rezervasyon kısıtı uygulayan kuralı ekle.
- [x] Check-in ve no-show senaryolarını yerel ortamda test edip doğrula.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Faz 10 Tamamlanma Kaydı

### Özet ve doğrulama

- Rezervasyonlara global olarak benzersiz 6 haneli check-in kodu ve check-in zamanı eklendi; yalnızca rezervasyon sahibi, başlangıç ile 15. dakika aralığında doğru kodla check-in yapabilir.
- Dakikalık Vercel Cron, kimliği doğrulanmış no-show endpoint'ini çağırır. Check-in süresi geçen rezervasyonlar `NO_SHOW` olur; durum müsaitlik, çakışma ve kota sorgularında rezervasyonu serbest bırakır.
- Son 30 gündeki ikinci no-show'da yedi günlük kısıtlama uygulanır; mevcut daha uzun kısıtlama kısaltılmaz.
- Yerel doğrulama: Prisma migration uygulandı; `npm run test` (17 test), `npm run test:integration` (7 test), `npm run lint` ve `npm run build` başarılı. Cron endpoint smoke testi yetkisiz istekte 401, geçerli geçici test sırrıyla 200 verdi.
- Dağıtım ortamında Vercel Cron'un çalışması için `CRON_SECRET` değişkeni tanımlanmalıdır (`.env.example` içinde örnek anahtar adı bulunur).

### Değişen ve oluşturulan dosyalar

- `.env.example`
- `docs/roadmap/faz-10.md`
- `prisma/schema.prisma`
- `prisma/migrations/20261223180000_add_checkin_no_show/migration.sql`
- `src/app/actions/reservations.ts`
- `src/app/api/cron/no-show/route.ts`
- `src/app/my-reservations/my-reservations.tsx`
- `src/app/my-reservations/page.tsx`
- `src/app/reservations/page.tsx`
- `src/lib/availability.ts`
- `src/lib/reservation-policy.test.ts`
- `src/lib/reservation-policy.ts`
- `src/lib/reservation-schemas.test.ts`
- `src/lib/reservation-schemas.ts`
- `src/lib/reservations.integration.test.ts`
- `src/lib/reservations.ts`
- `vercel.json`

FAZ 11'e geçilmedi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
