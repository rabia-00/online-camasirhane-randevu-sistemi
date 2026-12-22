# Faz 2: Veritabanı Mimarisi ve Prisma Şeması (`faz-2.md`)

> Bu dosya yalnızca Faz 2 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [ ] Prisma `6.3.1` kurulumunu yap ve PostgreSQL `17.2` bağlantı dizesini `.env` ile `.env.example` dosyalarında yapılandır.
- [ ] `User` modelini (id, ad-soyad, e-posta, parola hash, blok/daire no, rol: `RESIDENT`/`ADMIN`, haftalık kota, ceza bitiş tarihi) tanımla.
- [ ] `Machine` modelini (id, makine kodu, adı, türü: `WASHER`/`DRYER`, kapasite kg, program süresi dk, durum: `ACTIVE`/`MAINTENANCE`/`OUT_OF_ORDER`) tanımla.
- [ ] `Reservation` ve `MaintenanceReport` modellerini ilişkileri ve bileşik indeksleriyle (`@@index([machineId, startTime, endTime])`) şemaya ekle.
- [ ] İlk migration işlemini (`npx prisma migrate dev`) çalıştır ve örnek admin, sakin ve makineler içeren `prisma/seed.ts` dosyasını yaz.
- [ ] Veritabanı tablolarını ve seed verilerini yerel ortamda doğrulayıp GitHub'a push et.

## Tamamlanma ölçütü

- [ ] Bu fazdaki tüm görevler tamamlandı.
- [ ] İlgili akışlar yerel ortamda doğrulandı.
- [ ] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [ ] Değişiklikler GitHub'a commit/push edildi.
- [ ] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
