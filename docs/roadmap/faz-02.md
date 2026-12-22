# Faz 2: Veritabanı Mimarisi ve Prisma Şeması (`faz-2.md`)

> Bu dosya yalnızca Faz 2 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Prisma `6.3.1` kurulumunu yap ve PostgreSQL `17.2` bağlantı dizesini `.env` ile `.env.example` dosyalarında yapılandır.
- [x] `User` modelini (id, ad-soyad, e-posta, parola hash, blok/daire no, rol: `RESIDENT`/`ADMIN`, haftalık kota, ceza bitiş tarihi) tanımla.
- [x] `Machine` modelini (id, makine kodu, adı, türü: `WASHER`/`DRYER`, kapasite kg, program süresi dk, durum: `ACTIVE`/`MAINTENANCE`/`OUT_OF_ORDER`) tanımla.
- [x] `Reservation` ve `MaintenanceReport` modellerini ilişkileri ve bileşik indeksleriyle (`@@index([machineId, startTime, endTime])`) şemaya ekle.
- [ ] İlk migration işlemini (`npx prisma migrate dev`) çalıştır ve örnek admin, sakin ve makineler içeren `prisma/seed.ts` dosyasını yaz.
- [ ] Veritabanı tablolarını ve seed verilerini yerel ortamda doğrulayıp GitHub'a push et.

## Tamamlanma ölçütü

- [ ] Bu fazdaki tüm görevler tamamlandı.
- [ ] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.

## FAZ2 uygulama kaydı

- **Durum:** Kısmen tamamlandı — canlı PostgreSQL doğrulaması bekliyor.
- **Tamamlanan:** Prisma `6.3.1` ve PostgreSQL bağlantı yapılandırması; tüm modeller, enumlar, ilişkiler ve indeksler; seed betiği; başlangıç migration dosyası.
- **Doğrulama:** Prisma `validate`, Prisma Client üretimi, migration SQL'inin Prisma şemasından üretilen SQL ile birebir eşleşmesi, `npm run lint` ve `npm run build` başarılı. PostgreSQL erişimi ve `migrate dev` komutu denendi.
- **Blokaj:** Yerel PostgreSQL servisi `localhost:5432` üzerinde yanıt vermiyor. `npx prisma migrate dev` `P1001` hatası verdi; migration veritabanına uygulanmadı, seed çalıştırılmadı ve tablolar/veriler canlı doğrulanmadı.
- **Değişen/oluşturulan izlenen dosyalar:** `.env.example`, `package.json`, `package-lock.json`, `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/migrations/migration_lock.toml`, `prisma/migrations/20261222113500_init_database/migration.sql` ve `docs/roadmap/faz-02.md`.
- **Yerel ve repoya eklenmeyen dosya:** `.env` (makineye özel bağlantı ayarı; `.gitignore` kapsamındadır).
- **Bekleyen adımlar:** PostgreSQL servisini çalıştırmak, migration ve seed'i uygulayıp doğrulamak; veritabanı doğrulanmadan Faz 2'yi tamamlanmış saymamak ve Faz 3'e geçmemek.
