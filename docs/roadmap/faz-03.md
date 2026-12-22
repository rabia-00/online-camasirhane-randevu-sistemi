# Faz 3: Kimlik Doğrulama, Rol Yönetimi ve Güvenlik Katmanı (`faz-3.md`)

> Bu dosya yalnızca Faz 3 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [ ] Auth.js `5.0.0-beta.25` ile e-posta/şifre ve daire numarası tabanlı kayıt ve giriş sistemini kur.
- [ ] Parolaları `bcryptjs` `2.4.3` ile hash'le ve oturum çerezlerini `HttpOnly` / `Secure` olarak yapılandır.
- [ ] `RESIDENT` ve `ADMIN` rolleri için `middleware.ts` tabanlı rota koruması ekle (`/admin/*` yollarını yalnızca yöneticilere aç).
- [ ] Kayıt ve giriş formları için Zod `3.24.1` doğrulama şemalarını ve kullanıcı dostu Türkçe hata mesajlarını yaz.
- [ ] Giriş, kayıt ve yetkisiz erişim yönlendirmelerini yerel ortamda test et ve GitHub'a commit at.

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
