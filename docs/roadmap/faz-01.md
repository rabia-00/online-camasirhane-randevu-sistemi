# Faz 1: Proje İskeleti, Dokümantasyon ve GitHub Kurulumu (`faz-1.md`)

> Bu dosya yalnızca Faz 1 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Next.js `15.1.6`, TypeScript `5.7.3` ve Tailwind CSS `3.4.17` kullanarak proje iskeletini oluştur.
- [x] Kapak sayfası niteliğindeki `README.md` dosyasını proje özeti, teknoloji sürümleri, klasör hiyerarşisi ve kurulum komutlarıyla hazırla.
- [x] `PROJE_MAKALESI.md` dosyasında problem tanımı, çözüm mimarisi, hedef kitle ve kazanımları eksiksiz dokümante et.
- [x] `.cursor/rules/` dizini altında `01-guvenlik.md`, `02-performans.md`, `03-ux-deneyimi.md` ve `04-frontend-tasarim.md` dosyalarını oluştur.
- [x] ESLint `9.19.0` ve Prettier `3.4.2` yapılandırmalarını tamamla.
- [x] Yerel sunucuyu `npm run dev` ile hatasız ayağa kaldır ve ilk sürümü GitHub deposuna push et.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## FAZ1 tamamlanma kaydı

- **Özet:** Next.js App Router proje iskeleti, Türkçe başlangıç sayfası, dokümantasyon ve geliştirme kalite araçları hazırlandı.
- **Doğrulama:** `npm run lint`, `npm run format:check` ve `npm run build` başarılı oldu. `npm run dev` yerel sunucusu HTTP 200 yanıtı verdi. Kurulu sürümler `next@15.1.6`, `typescript@5.7.3`, `tailwindcss@3.4.17`, `eslint@9.19.0` ve `prettier@3.4.2` olarak doğrulandı.
- **Dosyalar:** `package.json`, `package-lock.json`, `.gitignore`, `.env.example`, `.prettierrc.json`, `eslint.config.mjs`, `next.config.ts`, `postcss.config.mjs`, `tailwind.config.ts`, `tsconfig.json`; `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/favicon.ico`; `public/file.svg`, `public/globe.svg`, `public/next.svg`, `public/vercel.svg`, `public/window.svg`; `README.md`, `PROJE_MAKALESI.md`, `.cursor/rules/01-guvenlik.md`, `.cursor/rules/02-performans.md`, `.cursor/rules/03-ux-deneyimi.md`, `.cursor/rules/04-frontend-tasarim.md`.
- **GitHub:** FAZ1 commitleri `d2a7ee0`, `ec27ec4` ve `df503f9` uzak `main` dalına gönderildi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
