# Faz 7: Atomik Randevu Oluşturma ve Çakışma Önleme (`faz-7.md`)

> Bu dosya yalnızca Faz 7 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [ ] Aynı makine ve zaman dilimine eşzamanlı gelen istekleri engellemek için Prisma `$transaction` tabanlı çakışma kontrolü yaz.
- [ ] Kullanıcının haftalık maksimum randevu kotasını (ör. haftada en fazla 2 yıkama + 2 kurutma) denetleyen iş kuralını ekle.
- [ ] Kullanıcının aktif ceza kısıtı bulunup bulunmadığını ve aynı saatte başka bir yıkama makinesi rezervasyonu olup olmadığını kontrol et.
- [ ] Tüm randevu isteklerini sunucu tarafında Zod ile doğrula ve açıklayıcı Türkçe hata mesajları döndür.
- [ ] Çakışma ve kota sınırlarını yerel ortamda test edip GitHub'a commit at.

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
