# Faz 14: Güvenlik Sıkılaştırma, Hız Optimizasyonu ve Testler (`faz-14.md`)

> Bu dosya yalnızca Faz 14 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [ ] Kimlik doğrulama ve randevu Server Action'larına IP/kullanıcı bazlı rate limiting ve güvenlik başlıkları (`CSP`, `X-Frame-Options`) ekle.
- [ ] Vitest `3.0.4` ile slot hesaplama, çakışma önleme, haftalık kota kontrolü, check-in süresi ve no-show kuralları için birim testlerini yaz.
- [ ] Eşzamanlı randevu isteklerini simüle eden testlerle yarış durumlarının (race condition) oluşmadığını doğrula.
- [ ] `npm run build` ve `npm run lint` komutlarını çalıştırarak tüm tip ve derleme uyarılarını sıfırla.
- [ ] Test sonuçlarını ve güvenlik iyileştirmelerini GitHub'a push et.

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
