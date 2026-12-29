# Çamaşırhane Randevu Sistemi – Kullanım Kılavuzu

Bu kılavuz, yurt çamaşırhane randevu sisteminin **Öğrenci (Kullanıcı)** ve **Yönetici (Admin)** akışlarını adım adım açıklar.

---

## 1. Öğrenci (Kullanıcı) Kullanım Kılavuzu

### 1.1 Kayıt Olma ve Giriş Yapma
* **Kayıt Olma:** Hesabınız yoksa **Kayıt Ol** ekranından **ad soyad, e-posta, şifre, blok numarası ve oda numarası** bilgilerinizi girerek kayıt oluşturun. Hesabınız yönetici (admin) tarafından onaylandıktan sonra aktif hale gelir.
* **Giriş Yapma:** Onaylı hesabınız varsa **Giriş Yap** ekranından **e-posta, şifre, blok numarası ve oda numarası** bilgilerinizle giriş yapabilirsiniz.

### 1.2 Randevu Alma ve Yönetme (`Randevu` / `Randevularım`)
1. Giriş yaptıktan sonra **Randevu** bölümüne gidin.
2. **3 Günlük Rezervasyon:** Randevular yalnızca **bugün dahil önümüzdeki 3 gün** için alınabilir (örneğin ayın 29'undaysanız 29, 30 ve 31'i için randevu oluşturabilirsiniz).
3. Sistemdeki **30 makineden** istediğinizi ve uygun bir saati seçerek randevunuzu oluşturun.
4. **Randevu Takibi:** **Randevularım** sayfasında **bekleyen**, **aktif** ve **geçmiş** tüm randevularınızı görüntüleyebilirsiniz.
5. **İptal:** Oluşturduğunuz bir randevuyu yine **Randevularım** bölümünden iptal edebilirsiniz.

### 1.3 Randevu Takası (`Randevularım`)
* Başka bir öğrenciyle randevunuzu **Randevularım** kısmından takas edebilirsiniz.
* **Aynı gün kuralı:** Takas yalnızca **aynı gün** içinde olan randevular arasında yapılabilir.
* **Onay süresi:** Başlatılan bir takas talebini onaylamak için **15 dakika** süre vardır.

### 1.4 Makineleri İnceleme (`Makineler`)
* **Makineler** bölümünden çamaşırhanedeki makinelerin **kapasite** bilgilerini görüntüleyebilirsiniz.

### 1.5 Arıza Bildirimi (`Arıza Bildir`)
1. Arızalı olduğunu gördüğünüz makine için **Arıza Bildir** bölümüne gidin.
2. İlgili **makineyi** seçin, **arıza kategorisini** belirleyin ve **açıklama** yazarak bildirimi gönderin.
3. Daha önce gönderdiğiniz arıza bildirimlerini de yine aynı sayfadan takip edebilirsiniz.

### 1.6 Oda Değiştirme Talebi (`Panel`)
* Giriş yaparken blok ve oda numarası kullanıldığı için, yurt içinde başka bir odaya geçtiyseniz **Panel** kısmındaki **Oda Değiştirme Talebi** alanını kullanın.
* Yeni **blok** ve **oda numaranızı** yazarak talebinizi gönderin. Değişiklik, admin onayından sonra geçerli olur.

---

## 2. Yönetici (Admin) Kullanım Kılavuzu

### 2.1 Giriş ve Yönetici Paneline Geçiş
1. Admin, öğrencilerle aynı giriş ekranını kullanır; ancak **blok ve oda numarası girmesine gerek yoktur**.
2. Giriş sonrası açılan **Panel** ekranındaki **"Yönetici Paneline Git"** butonuna tıklayarak yönetim paneline (`/admin`) geçiş yapılır.

### 2.2 Hesap ve Oda Değişikliği Onayları
* **Kayıt Onayları:** Yeni kayıt olup onay bekleyen öğrenci hesapları yönetici panelinde listelenir; admin uygun gördüğü hesapları onaylar.
* **Oda Değişikliği Talepleri:** Öğrencilerin gönderdiği oda değiştirme talepleri doğrudan panele ve yönetici paneline düşer; admin talepleri inceleyip onaylayabilir.

### 2.3 Kullanım Analitiği (`/admin`)
Güncel gün ve hafta özeti (Türkiye saatine göre) tek ekranda izlenebilir:
* **Özet Metrikler:** *Bugünkü randevular*, *Bu haftaki randevular*, *Haftalık makine doluluğu (%)*, *Haftalık iptal oranı (%)* ve *Haftalık gelmeme oranı (%)*.
* **Haftalık Yoğunluk Dağılımı:** Pzt–Paz günleri ve 07:00–22:00 saatleri arasında tamamlanan ve onaylanan randevuların başlangıç saatine göre yoğunluk tablosu.
* **Rapor İndirme:** Sağ üstteki **"Makine raporunu CSV indir"** butonu ile makine verileri CSV formatında dışa aktarılabilir.

### 2.4 Makine Bazlı Çalışma ve Arıza Sayısı
* Her makine (ör. `YIKAMA-03` – `YIKAMA-18` ve diğerleri) için **Toplam çalışma** (tamamlanmış randevular) ve **Arıza bildirimi** (tüm bildirimler) sayıları liste halinde görüntülenir.

### 2.5 Arıza Yönetimi ve Makineyi Yeniden Açma
* **Öğrenci Arıza Bildirimleri:** İnceleme bekleyen yeni bildirimler bu bölümde toplanır; makine kontrol edilip onarıldıktan sonra yeniden kullanıma açılır.
* **Arıza Bildirimleri:** İncelenen (`Normal · İnceleniyor`) ve çözülen (`Normal · Çözüldü`) kayıtlar listelenir; her kayıtta makine adı/kodu (ör. *Kurutma Makinesi 1 · KURUTMA-01*), bildiren öğrencinin adı ve blok/daire bilgisi, arıza açıklaması ile tarih/saat görünür.
* Onarım tamamlandığında **"Çözüldü, makineyi aç"** butonuna tıklanır ve ilgili makine otomatik olarak yeniden kullanıma açılır.

### 2.6 Yeni Makine Ekleme
* Yönetici panelinin alt kısmındaki **Yeni makine ekle** bölümünden **Makine kodu** ve **Makine adı** girilerek sisteme yeni makine tanımlanabilir.
