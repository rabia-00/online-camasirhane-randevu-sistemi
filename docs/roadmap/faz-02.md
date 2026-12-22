# Faz 2: Veritabanı Mimarisi ve Prisma Şeması (`faz-2.md`)

> Bu dosya yalnızca Faz 2 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Prisma `6.3.1` kurulumunu yap ve PostgreSQL `17.2` bağlantı dizesini `.env` ile `.env.example` dosyalarında yapılandır.
- [x] `User` modelini (id, ad-soyad, e-posta, parola hash, blok/daire no, rol: `RESIDENT`/`ADMIN`, haftalık kota, ceza bitiş tarihi) tanımla.
- [x] `Machine` modelini (id, makine kodu, adı, türü: `WASHER`/`DRYER`, kapasite kg, program süresi dk, durum: `ACTIVE`/`MAINTENANCE`/`OUT_OF_ORDER`) tanımla.
- [x] `Reservation` ve `MaintenanceReport` modellerini ilişkileri ve bileşik indeksleriyle (`@@index([machineId, startTime, endTime])`) şemaya ekle.
- [x] İlk migration işlemini (`npx prisma migrate dev`) çalıştır ve örnek admin, sakin ve makineler içeren `prisma/seed.ts` dosyasını yaz.
- [x] Veritabanı tablolarını ve seed verilerini yerel ortamda doğrulayıp GitHub'a push et.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.

## FAZ2 uygulama kaydı

- **Durum:** Tamamlandı.
- **Tamamlanan:** Prisma `6.3.1` ve PostgreSQL bağlantı yapılandırması; tüm modeller, enumlar, ilişkiler ve indeksler; başlangıç migration'ı ve idempotent seed betiği.
- **Doğrulama:** PostgreSQL `17.12` üzerinde migration uygulandı ve Prisma `migrate status` şemayı güncel gösterdi. Seed tekrar çalıştırıldı; doğrulanan tablolar: 2 kullanıcı (admin ve sakin), 3 makine, 0 rezervasyon ve 0 bakım raporu. Prisma `validate`/Client üretimi, migration SQL eşleşmesi, `npm run format:check`, `npm run lint`, `npm run build` ve `npm audit` (0 güvenlik açığı) başarılı.
- **Güvenlik düzeltmesi:** Next.js `15.5.31`, `eslint-config-next` `15.5.31`, ESLint `9.39.5` ve PostCSS `8.5.23` sürümlerine güncellendi; Next.js'in PostCSS bağımlılığı override ile yamalı sürüme sabitlendi. README teknoloji sürümleri güncellendi.
- **Değişen/oluşturulan izlenen dosyalar:** `README.md`, `.env.example`, `package.json`, `package-lock.json`, `prisma/schema.prisma`, `prisma/seed.ts`, `prisma/migrations/migration_lock.toml`, `prisma/migrations/20261222113500_init_database/migration.sql` ve `docs/roadmap/faz-02.md`.
- **Yerel ve repoya eklenmeyen dosya:** `.env` (makineye özel bağlantı ayarı; `.gitignore` kapsamındadır).
- **GitHub:** FAZ 2 değişiklikleri `main` dalına gönderildi. Veritabanı yerel geliştirme için `localhost:5432` üzerinde çalışır durumda.
