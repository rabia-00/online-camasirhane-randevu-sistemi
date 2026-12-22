# Faz 4: Tasarım Sistemi ve Ortak Arayüz Bileşenleri (`faz-4.md`)

> Bu dosya yalnızca Faz 4 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Shadcn/UI (`CLI v2.3.0`) ve Lucide React `0.474.0` kurulumunu yaparak temel bileşenleri (`Button`, `Card`, `Badge`, `Dialog`, `Toast`, `Skeleton`) ekle.
- [x] Aydınlık/karanlık tema uyumlu renk paletini ve erişilebilir kontrast tokenlarını yapılandır.
- [x] Mobil öncelikli alt gezinme çubuğu (Bottom Nav) ve masaüstü üst menü (Navbar) düzenini oluştur.
- [x] Makine durumlarını ikon + metin + renkle gösteren erişilebilir durum rozetlerini (Boş, Kullanımda, Rezerve, Bakımda) tasarla.
- [x] Tüm ortak bileşenleri mobil ve masaüstü görünümde yerel ortamda doğrulayıp GitHub'a push et.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Tamamlama kaydı

- **Özet:** Shadcn uyumlu ortak arayüz bileşenleri, açık/koyu tema tokenları, responsive üst/alt gezinme ve erişilebilir makine durum rozetleri eklendi. Faz 5'e geçilmedi.
- **Doğrulama:** `npm run lint`, `npm exec -- tsc --noEmit` ve `npm run build` başarılı. Yerel tarayıcıda ana sayfa, giriş/kayıt ekranları ve 390px/1440px gezinme kontrolleri yapıldı; yatay taşma görülmedi. Koyu tema tercihi de doğrulandı.
- **Kontrast:** Açık temada birincil/beyaz 7.21:1, muted/beyaz 6.08:1; koyu temada birincil/zemin 10.86:1, muted/zemin 9.13:1.
- **GitHub:** `main` dalına commit edilip push edildi.
- **Değişen/oluşturulan dosyalar:**
  - `docs/roadmap/faz-04.md`
  - `components.json`, `package.json`, `package-lock.json`, `tailwind.config.ts`
  - `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`
  - `src/app/admin/page.tsx`, `src/app/dashboard/page.tsx`
  - `src/app/login/page.tsx`, `src/app/login/login-form.tsx`
  - `src/app/register/page.tsx`, `src/app/register/register-form.tsx`
  - `src/components/app-navigation.tsx`, `src/components/machine-status-badge.tsx`
  - `src/components/ui/badge.tsx`, `src/components/ui/button.tsx`, `src/components/ui/card.tsx`
  - `src/components/ui/dialog.tsx`, `src/components/ui/skeleton.tsx`
  - `src/components/ui/toast.tsx`, `src/components/ui/toast-provider.tsx`
  - `src/lib/utils.ts`

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
