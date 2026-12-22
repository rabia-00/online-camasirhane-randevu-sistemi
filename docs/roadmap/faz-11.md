# Faz 11: Arıza Bildirimi ve Bakım Yönetim Modülü (`faz-11.md`)

> Bu dosya yalnızca Faz 11 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [ ] Sakinlerin arızalı makineyi seçip arıza kategorisi (su almıyor, sıkmıyor, kapak kilidi, kurutmuyor) ve açıklama girebileceği formu oluştur.
- [ ] Kritik arıza bildirildiğinde makineyi otomatik `OUT_OF_ORDER` durumuna alıp yeni rezervasyonlara kapat.
- [ ] Arızalanan makinede ileri tarihli randevusu bulunan kullanıcıları tespit edip alternatif boş makineye aktarma veya iptal bildirimi gönderme mantığını kur.
- [ ] Yönetici panelinde arıza kayıtlarını inceleme, çözme ve makineyi tekrar `ACTIVE` durumuna alma akışını tamamla.
- [ ] Arıza bildirim ve makine kapatma döngüsünü yerel ortamda test et.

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
