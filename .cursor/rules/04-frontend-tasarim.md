# AI Geliştirme Kuralı

## Kural 04 — Front-End Tasarım Kalitesi (`04-frontend-tasarim.md`)

1. **Mobil Öncelikli (Mobile-First) Tasarım:**
   - Kullanıcıların büyük çoğunluğunun çamaşırhanede telefon kullanacağı varsayımıyla tüm ekranlar önce `360px–430px` mobil genişlikte kusursuz çalışacak şekilde tasarlanmalıdır.
   - Mobil ekranlarda tek elle erişimi kolaylaştıran alt gezinme çubuğu (Bottom Navigation) kullanılmalıdır.
2. **Renk Körlüğüne Duyarlı Erişilebilir Durum Göstergeleri:**
   - Makine ve slot durumları (Boş, Dolu, Seçili, Bakımda) yalnızca renkle değil; ikon, metin etiketi ve kenarlık stilleriyle birlikte ayırt edilmelidir.
   - Tüm etkileşimli öğelerde WCAG AA kontrast oranları ve klavye odak (`focus-visible`) halkaları sağlanmalıdır.
3. **Yükleme İskeletleri ve Boş Durumlar (Empty States):**
   - Veri çekilirken sayfa zıplamalarını (CLS) önlemek için içerik boyutuna uygun `Skeleton` bileşenleri gösterilmelidir.
   - Aktif randevu veya bildirim bulunmadığında boş beyaz ekran yerine açıklayıcı ikon ve eylem butonu içeren "Boş Durum" kartları sunulmalıdır.
4. **Bileşen Tutarlılığı:**
   - Tüm buton, kart, rozet ve diyalog pencereleri `Shadcn/UI` tasarım tokenları (`primary`, `muted`, `destructive`, `border`) üzerinden standartlaştırılmalıdır.

---
