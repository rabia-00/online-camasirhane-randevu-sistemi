# Faz 12: Uygulama İçi Bildirim Merkezi ve Hatırlatmalar (`faz-12.md`)

> Bu dosya yalnızca Faz 12 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Randevu onayı, başlangıç hatırlatması (15 dk kala), yıkama bitiş uyarısı ve arıza kaynaklı iptal bildirimlerini veritabanında üreten servisi kur.
- [x] Üst menüde okunmamış bildirim sayacını (badge) ve bildirim çekmecesini (Notification Drawer) oluştur.
- [x] Bildirimleri tek tek veya tümünü "Okundu olarak işaretle" işlevleriyle tamamla.
- [x] Bildirim sorgularını sayfalama (pagination) ve indekslerle hızlandır.
- [x] Bildirim tetikleyicilerini yerel ortamda test edip GitHub'a aktar.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Tamamlanma Özeti (2026-12-23)

- Randevu oluşturulunca onay bildirimi aynı veritabanı işlemi içinde kaydedilir. Dakikalık cron, başlangıca 15 dakika kalan randevular için hatırlatma üretir; check-in yapılmış ve bitiş zamanı geçmiş rezervasyonları `COMPLETED` durumuna alıp bitiş bildirimi oluşturur.
- Kritik arıza nedeniyle iptal edilen rezervasyonlar için iptal bildirimi aynı bakım işlemi içinde üretilir. Bildirim olay anahtarları tekrar eden cron çalıştırmalarında çift bildirimi engeller.
- Oturum açmış kullanıcılar üst menüden okunmamış sayacını ve bildirim çekmecesini kullanabilir; bildirimleri tek tek/tümü okundu işaretleyebilir ve oluşturulma zamanı + kimlik anahtarlı sayfalama ile daha eski kayıtları yükleyebilir.
- Yerel doğrulama: bildirim migration'ı uygulandı ve `prisma migrate status` güncel; `npm run lint`, `npm test` (17/17), `npm run test:integration` (11/11), `tsc --noEmit` ve `npm run build` başarılı.
- GitHub aktarımı: commit/push tamamlandı.

### Değişen ve oluşturulan dosyalar

- `prisma/schema.prisma`
- `prisma/migrations/20261223200000_phase_12_notifications/migration.sql`
- `src/app/actions/notifications.ts`
- `src/app/api/cron/no-show/route.ts`
- `src/components/app-navigation.tsx`
- `src/components/app-navigation-client.tsx`
- `src/components/notification-center.tsx`
- `src/lib/maintenance.ts`
- `src/lib/notifications.ts`
- `src/lib/reservations.integration.test.ts`
- `src/lib/reservations.ts`
- `docs/roadmap/faz-12.md`

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
