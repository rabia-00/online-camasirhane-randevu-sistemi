# Proje Makalesi — Çamaşırhane Randevu Sistemi

### 5.1. Problem Tanımı

Öğrenci yurtları, apartlar ve çok katlı konut sitelerindeki ortak çamaşırhanelerde sınırlı sayıdaki yıkama ve kurutma makinesinin plansız kullanımı ciddi operasyonel sorunlara yol açmaktadır:

- **Belirsizlik ve Zaman Kaybı:** Sakinler makinelerin boş olup olmadığını öğrenmek için fiziksel olarak çamaşırhaneye inmek zorunda kalmakta, dolu makineler nedeniyle zaman kaybetmektedir.
- **Çakışmalar ve Adaletsiz Kullanım:** Kağıt listeler veya mesajlaşma grupları üzerinden yürütülen düzensiz süreçler, aynı saat dilimine birden fazla kişinin gelmesine ve tek bir kullanıcının haftalık kapasiteyi tekeline almasına neden olmaktadır.
- **Hayalet Rezervasyonlar (No-Show):** Randevu alıp saatinde gelmeyen kullanıcılar makinelerin atıl kalmasına yol açmaktadır.
- **Arıza Takipsizliği:** Arızalanan makineler zamanında raporlanmadığı için yeni kullanıcılar bozuk makinelere randevu alarak mağdur olmaktadır.

### 5.2. Çözüm Mimarisi

Bu problemlere çözüm olarak **Next.js 15.1.6 (App Router)**, **TypeScript 5.7.3**, **PostgreSQL 17.2** ve **Prisma 6.3.1** tabanlı merkezi bir rezervasyon ve envanter yönetim mimarisi tasarlanmıştır:

- **Atomik Rezervasyon Motoru:** Eşzamanlı gelen randevu isteklerinde yarış durumlarını (race condition) önlemek için PostgreSQL üzerinde Prisma `$transaction` tabanlı izolasyon katmanı kullanılır.
- **Slot ve Tampon Süre Algoritması:** Çalışma saatleri, program süreleri ve makineler arası havalandırma/boşaltma tampon süreleri dinamik olarak hesaplanarak yalnızca gerçekçi zaman dilimleri sunulur.
- **Check-in ve Otomatik No-Show Mekanizması:** 6 haneli onay kodu/QR doğrulaması ile randevusuna gelmeyen kullanıcıların slotları 15 dakika sonunda otomatik olarak boşa çıkarılır ve tekrarlayan ihlallerde geçici kota kısıtı uygulanır.
- **Rol Tabanlı Mimari (`RESIDENT` & `ADMIN`):** Auth.js `v5.0.0-beta.25` ve middleware koruması ile sakinlerin hızlı rezervasyon akışı ile yöneticilerin envanter, bakım ve analitik ekranları birbirinden ayrılır.

### 5.3. Hedef Kitle

- **Birincil Kullanıcılar (Sakinler / `RESIDENT`):** Öğrenci yurtları, apartlar ve site sakinleri (mobil cihazlarından saniyeler içinde uygun makine bulmak ve rezervasyon yapmak isteyen son kullanıcılar).
- **Sistem Yöneticileri (`ADMIN`):** Yurt idarecileri, tesis müdürleri ve teknik bakım sorumluları (makine envanterini, arıza kayıtlarını ve kullanım yoğunluğunu takip eden karar vericiler).

### 5.4. Beklenen Kazanımlar

- **Zaman Tasarrufu ve Erişilebilirlik:** Sakinlerin çamaşırhaneye gitmeden anlık doluluk durumunu görmesi ve en fazla 3 tıklamayla randevu oluşturması.
- **Makine Kullanım Verimliliği:** Otomatik no-show iptalleri ve ardışık yıkama-kurutma önerileriyle makinelerin atıl kalma süresinin en aza indirilmesi.
- **Adil Kota Yönetimi:** Haftalık yıkama/kurutma kotaları sayesinde tüm sakinlere eşit erişim hakkı tanınması.
- **Proaktif Bakım Süreci:** Kullanıcıların anında arıza bildirebilmesi ve sistemin arızalı makineyi otomatik olarak rezervasyona kapatmasıyla mağduriyetlerin önlenmesi.

---
