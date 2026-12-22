# Faz 3: Kimlik Doğrulama, Rol Yönetimi ve Güvenlik Katmanı (`faz-3.md`)

> Bu dosya yalnızca Faz 3 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Auth.js ile e-posta/şifre ve daire numarası tabanlı kayıt ve giriş sistemini kur. Güvenlik denetiminde beta.25 sürümünde kritik açıklar bulunduğundan yamalı `5.0.0-beta.32` kullanıldı.
- [x] Parolaları `bcryptjs` `2.4.3` ile (12 salt round) hash'le ve oturum çerezlerini `HttpOnly`, `SameSite=Lax` ve üretimde `Secure` olarak yapılandır.
- [x] `RESIDENT` ve `ADMIN` rolleri için `src/middleware.ts` tabanlı rota koruması ekle (`/admin/*` yollarını yalnızca yöneticilere aç).
- [x] Kayıt ve giriş formları için Türkçe hata mesajlı Zod şemalarını yaz. İstenen `3.24.1` sürümünde yüksek önem dereceli açık bulunduğundan yamalı `4.6.7` kullanıldı.
- [x] Giriş, kayıt, rol/yetkisiz erişim yönlendirmelerini ve giriş denemesi hız sınırını yerel ortamda test et; değişiklikleri GitHub'a commit/push et.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint`, `npm run format:check`, `npm run build` ve `npm audit` başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.

## FAZ 3 uygulama kaydı

- **Durum:** Tamamlandı; FAZ 4'e geçilmedi.
- **Kimlik doğrulama:** Auth.js Credentials ile kayıt/giriş, daire-blok eşleşmesi, bcryptjs 12 round parola hash'i, JWT rol/kimlik oturumu ve çıkış akışı eklendi. Kayıtlar sunucuda daima `RESIDENT` olur.
- **Yetkilendirme:** `src/middleware.ts` `/dashboard` ve `/admin` yollarını korur; anonim/bozuk oturumu girişe, sakinlerin admin isteğini sakin paneline yönlendirir. Admin sayfasında sunucu tarafı rol kontrolü de vardır.
- **Hız sınırı:** E-posta anahtarı SHA-256 ile saklanan PostgreSQL sayacı, 15 dakikada beş giriş denemesine izin verir; süresi geçen sayaçlar temizlenir.
- **Sürüm güvenliği:** Auth.js beta.25, Auth.js güvenlik duyurularında kritik açık aralığındaydı; yamalı beta.32'ye yükseltildi. Zod 3.24.1 için yüksek önem dereceli açık bildirildiğinden yamalı 4.6.7 kullanıldı. `npm audit` sıfır açık raporladı.
- **Yerel doğrulama:** Üretim sunucusunda örnek sakin girişi, yeni sakin kaydı ve yeni hesapla giriş, anonim yönlendirme, sakin için admin erişim reddi, admin erişimi ve altıncı başarısız denemede hız sınırı tarayıcıda doğrulandı. Geçici test kullanıcısı ve sayaç verisi test sonunda silindi.
- **Teknik doğrulama:** `npm run build`, `npm run lint`, `npm run format:check`, `npm audit` ve `prisma migrate status` başarılı; veritabanı üç migration ile güncel.
- **Değişen/oluşturulan dosyalar:**
  - `.env.example`, `README.md`, `package.json`, `package-lock.json`
  - `docs/roadmap/faz-03.md`
  - `prisma/schema.prisma`, `prisma/migrations/migration_lock.toml`
  - `prisma/migrations/20261222094343_auth_login_rate_limit/migration.sql`
  - `prisma/migrations/20261222095032_index_login_attempt_window/migration.sql`
  - `src/app/actions/auth.ts`, `src/app/page.tsx`
  - `src/app/admin/page.tsx`, `src/app/api/auth/[...nextauth]/route.ts`, `src/app/dashboard/page.tsx`
  - `src/app/login/login-form.tsx`, `src/app/login/page.tsx`
  - `src/app/register/register-form.tsx`, `src/app/register/page.tsx`
  - `src/auth.config.ts`, `src/auth.ts`, `src/middleware.ts`
  - `src/lib/auth-schemas.ts`, `src/lib/prisma.ts`, `src/types/next-auth.d.ts`
- **Eksik kalan:** Faz 3 gereksinimlerinden eksik yok. Build sırasında `jose` Edge Runtime `CompressionStream`/`DecompressionStream` kullanımına dair uyarı verdi; derleme ve doğrulanan kimlik/rol akışları başarılıydı.
