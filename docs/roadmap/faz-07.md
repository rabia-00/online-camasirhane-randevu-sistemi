# Faz 7: Atomik Randevu Oluşturma ve Çakışma Önleme (`faz-07.md`)

> Bu dosya yalnızca Faz 7 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Aynı makine ve zaman dilimine eşzamanlı gelen istekleri engellemek için Prisma `$transaction` tabanlı çakışma kontrolü yaz.
- [x] Kullanıcının haftalık maksimum randevu kotasını (ör. haftada en fazla 2 yıkama + 2 kurutma) denetleyen iş kuralını ekle.
- [x] Kullanıcının aktif ceza kısıtı bulunup bulunmadığını ve aynı saatte başka bir yıkama makinesi rezervasyonu olup olmadığını kontrol et.
- [x] Tüm randevu isteklerini sunucu tarafında Zod ile doğrula ve açıklayıcı Türkçe hata mesajları döndür.
- [x] Çakışma ve kota sınırlarını yerel ortamda test edip GitHub'a commit at.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Faz özeti ve değişen dosyalar

- `src/lib/reservations.ts` — kullanıcı ve makine satırlarını aynı Prisma transaction'ında kilitleyerek eşzamanlı rezervasyonları sıraya alır; makine çakışmasını 15 dakikalık tamponla, kullanıcının aktif cezasını, yıkama makinesi zaman çakışmasını ve haftalık tür bazlı kotayı denetler. İptal edilmiş randevular kota hesabına girmez.
- `src/lib/reservation-schemas.ts` — makine, gerçek takvim tarihi ve kanonik UTC saatini sunucu tarafında Zod ile doğrular.
- `src/lib/reservation-messages.ts` — doğrulama, çakışma, ceza ve kota sonuçları için açıklayıcı Türkçe mesajları sağlar.
- `src/app/actions/reservations.ts` — oturum gerektiren, doğrulanmış rezervasyonları oluşturan ve sonucu kullanıcıya bildiren server action.
- `src/app/reservations/page.tsx` — İstanbul saat dilimine göre tarih ve uygun makinelerin boş slotlarını gösteren rezervasyon ekranı.
- `src/components/app-navigation.tsx` — rezervasyon ekranına gezinme bağlantısı.
- `src/lib/availability.ts` — çalışma saati sınırlarını ve Pazartesi-Pazartesi haftalık kota aralığını hesaplar.
- `src/lib/availability.test.ts` — çalışma saatleri ve haftalık zaman aralığı sınırlarını doğrular.
- `src/lib/reservation-schemas.test.ts` — geçerli/geçersiz tarih, saat ve makine girişlerini doğrular.
- `src/lib/reservations.integration.test.ts` — PostgreSQL'de aynı makineye eşzamanlı istek, tampon sınırı, eşzamanlı kota, tür başına kota, iptal ve ceza/çakışma kurallarını test eder.
- `package.json` — birim test kapsamını ve `.env` kullanan `test:integration` komutunu tanımlar.
- `docs/roadmap/faz-07.md` — tamamlanma kutuları, değişen dosyalar ve doğrulama sonuçları.

## Doğrulama

- `npm run lint` — başarılı.
- `npx tsc --noEmit` — başarılı.
- `npm test` — 9 birim testi başarılı.
- `npm run test:integration` — yerel PostgreSQL'de 4 entegrasyon testi başarılı.
- `npx prisma validate` — başarılı; yeni şema/migrasyon gerekmiyor.
- `npm run build` — üretim derlemesi başarılı.
- Değişen dosyalarda Prettier kontrolü ve `git diff --check` — başarılı.

Eksik kalan Faz 7 işi yok. Faz 8'e geçilmedi.

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
