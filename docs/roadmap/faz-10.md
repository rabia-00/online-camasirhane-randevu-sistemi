# Faz 10: Makine Başı Check-in (Onay Kodu) ve No-Show Sistemi (`faz-10.md`)

> Bu dosya yalnızca Faz 10 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [ ] Her randevu için benzersiz 6 haneli onay kodu üret ve "Randevuyu Başlat (Check-in)" doğrulama akışını oluştur.
- [ ] Randevu başlangıç saatinden itibaren 15 dakika içinde check-in yapılmayan randevuları otomatik `NO_SHOW` olarak işaretleyen servisi yaz.
- [ ] `NO_SHOW` durumuna düşen zaman dilimini otomatik olarak diğer sakinlerin rezervasyonuna aç.
- [ ] Son 30 günde 2 kez randevusuna gelmeyen kullanıcıya otomatik 7 günlük geçici rezervasyon kısıtı uygulayan kuralı ekle.
- [ ] Check-in ve no-show senaryolarını yerel ortamda test edip doğrula.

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
