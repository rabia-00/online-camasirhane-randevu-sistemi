# Faz 13: Yönetici Analitik Paneli ve Kullanım Raporları (`faz-13.md`)

> Bu dosya yalnızca Faz 13 kapsamını içerir. Bu fazı ayrı bir AI sohbetinde çalıştırın.
> Önceki fazların tamamlandığını ve projenin yerel ortamda çalıştığını doğrulayın.

## Görevler

- [x] Günlük/haftalık toplam randevu, makine doluluk oranı, iptal ve no-show oranlarını gösteren yönetici özet kartlarını oluştur.
- [x] Haftanın günlerine ve saat dilimlerine göre yoğunluk dağılımını gösteren erişilebilir yoğunluk tablosu ekle.
- [x] Makine bazlı toplam çalışma sayısı ve arıza sıklığı raporunu hazırlayıp CSV formatında indirme özelliği ekle.
- [x] Yönetici paneli sorgularını sunucu tarafında önbellekleyerek hızlı yüklenmesini sağla.
- [x] Analitik panelini örnek verilerle yerel ortamda hatasız doğrula.

## Tamamlanma ölçütü

- [x] Bu fazdaki tüm görevler tamamlandı.
- [x] İlgili akışlar yerel ortamda doğrulandı.
- [x] `npm run lint` ve/veya ilgili testler başarıyla çalıştı.
- [x] Değişiklikler GitHub'a commit/push edildi.
- [x] Sonraki faza geçmeden önce mevcut fazın özeti ve değişen dosyalar kaydedildi.

## Tamamlanma özeti

- Yönetici paneline günlük ve haftalık randevu metrikleri, haftalık doluluk/iptal/no-show oranları, erişilebilir yoğunluk tablosu ve tamamlanan randevulara dayalı makine çalışma/arıza raporu eklendi.
- Makine CSV dışa aktarımı yönetici yetkisi ister; UTF-8 BOM, CSV kaçışlama ve formül enjeksiyonuna karşı koruma içerir.
- Yönetici paneli sorguları beş dakika önbelleğe alınır; randevu, makine, bakım ve cron değişikliklerinde önbellek geçersizleştirilir.
- Doğrulama: `npm test` (20 test), `npm run test:integration` (11 test), `npm run lint`, `npm run build`, Prisma migration durumu güncel.
- Eksik kalan: Yok.

### Değişen dosyalar

- `docs/roadmap/faz-13.md`
- `package.json`
- `src/app/actions/machines.ts`
- `src/app/actions/maintenance.ts`
- `src/app/actions/reservations.ts`
- `src/app/admin/admin-analytics.tsx`
- `src/app/admin/page.tsx`
- `src/app/api/admin/analytics/export/route.ts`
- `src/app/api/cron/no-show/route.ts`
- `src/lib/admin-analytics.test.ts`
- `src/lib/admin-analytics.ts`

## AI oturum talimatı

Yalnızca bu fazın kapsamındaki işleri yap. Önce mevcut depoyu ve ilgili dosyaları incele.
Tamamlanmış işleri yeniden yazma. Belirsiz veya eksik gereksinimleri varsayma; önce belirt.
Güvenlik, performans, UX ve front-end kuralları için `.cursor/rules/` dosyalarına uy.
