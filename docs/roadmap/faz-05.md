# Faz 5: Çamaşırhane ve Makine Envanter Yönetimi (`faz-05.md`)

> Bu dosya yalnızca Faz 5 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Yöneticilerin yeni yıkama ve kurutma makinesi ekleyebileceği Zod doğrulamalı form ve Server Action yapısını kur.
- [x] Makine bilgilerini düzenleme, program süresi tanımlama ve makine durumunu (`ACTIVE`, `MAINTENANCE`, `OUT_OF_ORDER`) güncelleme işlevlerini yaz.
- [x] Makine bakıma alındığında ilgili tarih aralığındaki mevcut aktif rezervasyonları tespit eden uyarı mekanizmasını ekle.
- [x] Sakinlerin tüm makineleri kapasite, program süresi ve anlık durumlarıyla listeleyebileceği envanter ekranını oluştur.
- [x] Envanter CRUD işlemlerini yerel ortamda test edip GitHub'a kaydet.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Faz özeti ve doğrulama

Makine ekleme, düzenleme, silme, durum yönetimi ve sakin envanter ekranı uygulandı.
Bakım aralığına denk gelen onaylı randevular yöneticiye listelenir. Randevu geçmişi
olan makinenin silinmesi engellenir; silme kontrolü ve işlemi transaction içinde
koşullu olarak yürütülür.

Değişen ve oluşturulan dosyalar:

- `src/lib/machine-schemas.ts` — makine formu ve bakım tarih aralığı Zod şemaları.
- `src/app/actions/machines.ts` — yönetici yetkili makine CRUD Server Action'ları.
- `src/app/admin/page.tsx` — yönetici envanter ekranı.
- `src/app/admin/machine-inventory-manager.tsx` — makine ekleme, düzenleme, silme ve geri bildirim formları.
- `src/app/machines/page.tsx` — sakinlerin makine envanteri.
- `src/components/machine-status-badge.tsx` — veritabanındaki makine durumlarının etiketleri.
- `src/components/app-navigation.tsx` — makine envanterine gezinme bağlantısı.
- `docs/roadmap/faz-05.md` — tamamlanma durumu, özet ve doğrulama notları.

Doğrulamalar:

- `npm run lint` — başarılı.
- `tsc --noEmit` — başarılı.
- `npm run build` — başarılı.
- `prisma validate` — başarılı.
- `prisma migrate status` — üç migrasyon da yerel veritabanına uygulanmış.
- `npm run prisma:seed` — başarılı.
- Makine Zod şema kontrolleri (geçerli oluşturma, geçersiz kapasite, eksik/ters bakım aralığı) — başarılı.
- Yerel CRUD entegrasyon kontrolleri — makine oluşturma/güncelleme, bakım aralığına denk gelen ve gelmeyen randevular, rezervasyon varken silme engeli ve rezervasyonsuz silme başarılı.
- `git diff --check` — başarılı.

Yerel PostgreSQL bağlantısı doğrulandı; gerekli veritabanı oluşturulup mevcut
migrasyonlar uygulandı. Testlerde oluşturulan geçici makine ve randevular temizlendi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
