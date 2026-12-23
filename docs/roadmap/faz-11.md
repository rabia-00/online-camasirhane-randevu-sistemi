# Faz 11: Arıza Bildirimi ve Bakım Yönetim Modülü (`faz-11.md`)

> Bu dosya yalnızca Faz 11 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Sakinlerin arızalı makineyi seçip arıza kategorisi (su almıyor, sıkmıyor, kapak kilidi, kurutmuyor) ve açıklama girebileceği formu oluştur.
- [x] Kritik arıza bildirildiğinde makineyi otomatik `OUT_OF_ORDER` durumuna alıp yeni rezervasyonlara kapat.
- [x] Arızalanan makinede ileri tarihli randevusu bulunan kullanıcıları tespit edip alternatif boş makineye aktarma veya iptal bildirimi gönderme mantığını kur.
- [x] Yönetici panelinde arıza kayıtlarını inceleme, çözme ve makineyi tekrar `ACTIVE` durumuna alma akışını tamamla.
- [x] Arıza bildirim ve makine kapatma döngüsünü yerel ortamda test et.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Tamamlanma Özeti (2026-12-23)

- Sakin `/maintenance` ekranından kategori, öncelik ve açıklamayla arıza bildirir; kritik bildirim makineyi `OUT_OF_ORDER` yapar.
- Kritik arızadaki gelecek randevular aynı türden uygun ve aktif makineye taşınır; yer bulunamazsa iptal edilir ve kullanıcının Randevularım ekranında bildirim gösterilir.
- Yönetici bildirimleri inceleyip işleme alabilir veya çözebilir. Makine, aynı makinede başka açık bildirim kalmadığında `ACTIVE` olur.
- Yerel doğrulama: migration uygulandı ve `prisma migrate status` güncel; `npm run lint`, `npm test` (17/17), `npm run test:integration` (10/10) ve `npm run build` başarılı.

### Değişen ve oluşturulan dosyalar

- `prisma/schema.prisma`
- `prisma/migrations/20261223190000_phase_11_maintenance_workflow/migration.sql`
- `src/app/actions/maintenance.ts`
- `src/app/admin/page.tsx`
- `src/app/admin/maintenance-report-manager.tsx`
- `src/app/maintenance/page.tsx`
- `src/app/maintenance/maintenance-report-form.tsx`
- `src/app/my-reservations/page.tsx`
- `src/app/my-reservations/my-reservations.tsx`
- `src/components/app-navigation.tsx`
- `src/lib/maintenance-schemas.ts`
- `src/lib/maintenance.ts`
- `src/lib/reservations.integration.test.ts`
- `docs/roadmap/faz-11.md`

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
