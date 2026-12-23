# Faz 6: Zaman Dilimi (Slot) ve Müsaitlik Hesaplama Motoru (`faz-6.md`)

> Bu dosya yalnızca Faz 6 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Çamaşırhane çalışma saatlerini (07:00–23:00) ve iki yıkama arası boşaltma/havalandırma tampon süresini (15 dk) yapılandır.
- [x] Seçilen tarih ve makine türüne göre müsait, dolu ve geçmiş zaman dilimlerini hesaplayan saf TypeScript algoritmasını yaz.
- [x] Veritabanı sorgularında bileşik indeksleri kullanarak günlük müsaitlik verisini tek sorguda döndüren servisi oluştur.
- [x] Geçmiş saat dilimlerinin otomatik olarak devre dışı (seçilemez) işaretlenmesini sağla.
- [x] Farklı tarih, makine ve tampon süre kombinasyonlarıyla slot üretimini yerel ortamda doğrula.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Faz özeti ve değişen dosyalar

- `src/lib/availability.ts` — çalışma saatleri, `Europe/Istanbul` yerel gün sınırları, 15 dakikalık slot/tampon ayarları, saf müsaitlik algoritması ve seçilen gün/makine türüne göre tek SQL sorgusu kullanan servis. Slot sonucu `AVAILABLE`, `OCCUPIED` veya `PAST` durumunu ve `disabled` seçilemezlik işaretini içerir. Mevcut `[status, type]` ve `[machineId, startTime, endTime]` bileşik indeksleri kullanılır.
- `src/lib/availability.test.ts` — gün sınırları, kapanış saatine sığma, geçmiş/dolu slotlar, tampon sınırları, farklı program süreleri/slot aralıkları/tamponlar, farklı tarihler ve geçersiz girdiler için odaklı testler.
- `package.json` — müsaitlik testlerini çalıştırmak için `npm test` komutu.
- `docs/roadmap/faz-06.md` — tamamlanan görevler ve ölçütler, dosya listesi ve doğrulama özeti.

## Doğrulama

- `npm test` — 6 müsaitlik testi başarılı.
- `npm run lint` — başarılı.
- `npx tsc --noEmit` — başarılı.
- `npx prisma validate` — başarılı.
- `npx prisma migrate status` — yerel PostgreSQL veritabanındaki üç migrasyon güncel.
- `npm run build` — başarılı.
- Yerel PostgreSQL servis duman testi — tek sorguyla 2026-12-24 yıkama makineleri (2 makine, 121 slot) ve 2026-12-25 kurutma makineleri (1 makine, 61 slot) döndü.
- `git diff --check` ve Prettier biçim kontrolü — başarılı.

Faz 6 kapsamında rezervasyon oluşturma akışı eklenmedi; slot servisi gelecek rezervasyon akışının kullanabileceği müsaitlik ve devre dışı durumlarını sağlar.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
