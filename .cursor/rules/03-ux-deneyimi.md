# AI Geliştirme Kuralı

## Kural 03 — Kullanıcı Deneyimi / UX (`03-ux-deneyimi.md`)

1. **3 Tıklama Kuralı:**
   - Bir sakin ana ekrana girdikten sonra en fazla **3 etkileşimde** (Tarih/Makine Seç -> Saat Seç -> Onayla) randevusunu tamamlayabilmelidir.
2. **Anlaşılır ve Yönlendirici Türkçe Geri Bildirimler:**
   - Teknik hata kodları yerine kullanıcıya çözüm sunan açık Türkçe mesajlar gösterilmelidir (ör. _"Bu saat dilimi az önce rezerve edildi. En yakın boş saat: 15:30"_).
   - Kota aşımı veya ceza kısıtı durumunda kalan süre ve kural gerekçesi net biçimde belirtilmelidir.
3. **Akıllı İş Akışı Kısayolları:**
   - Yıkama makinesi randevusu tamamlandığında kullanıcıya yıkama bitiş saatine uygun ilk boş kurutma makinesini tek tıkla rezerve etme önerisi sunulmalıdır.
4. **Anlık Durum ve Geri Bildirim:**
   - Form gönderimlerinde butonlar yüklenme durumuna (`disabled` + spinner) geçmeli, çift tıklamayla mükerrer istek oluşması engellenmelidir.
   - İşlem sonuçları kullanıcıyı yormayan Toast bildirimleriyle onaylanmalıdır.
