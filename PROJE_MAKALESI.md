# Proje Makalesi — Çamaşırhane Randevu Sistemi

## 1. Problem Tanımı

Öğrenci yurtları, apartlar ve çok katlı konut sitelerindeki ortak çamaşırhanelerde makine sayısının sınırlı olması; plansız kullanım, sıra belirsizliği ve eşit olmayan erişim sorunlarına yol açar.

- **Zaman kaybı:** Sakinler uygun makineyi görmek için çamaşırhaneye gitmek zorunda kalabilir.
- **Rezervasyon çakışmaları:** Kağıt listeler ve mesajlaşma grupları aynı zaman dilimine birden çok kişinin yazılmasına neden olabilir.
- **Kapasite adaletsizliği:** Haftalık kullanım sınırları olmayınca bazı kullanıcılar makinelerden orantısız yararlanabilir.
- **No-show:** Randevusuna gelmeyen kullanıcı, makine kapasitesinin atıl kalmasına neden olur.
- **Arızaların geç bildirilmesi:** Bozuk makineler zamanında kullanıma kapatılmadığında sakinler geçersiz randevu alabilir.

## 2. Çözüm ve Mimari

Uygulama, Next.js `15.5.31` App Router, TypeScript `5.7.3`, PostgreSQL ve Prisma `6.3.1` üzerine kuruludur. Auth.js `5.0.0-beta.32` oturum ve rol tabanlı erişim sağlar; Zod `4.6.7` sunucu tarafı girdi doğrulamasında, bcryptjs `2.4.3` parola hash'lemede kullanılır.

### Rezervasyon ve uygunluk

- Müsaitlik motoru Europe/Istanbul saat diliminde 07:00–23:00 çalışma saatlerini uygular; tüm makineler 60 dakika yıkama ve 10 dakika boşaltma payıyla, 70 dakikalık ardışık slotlarda çalışır.
- Randevu tarihi bugün ile sonraki iki takvim günüyle sınırlıdır. Rezervasyon işlemi kullanıcı ve makine satırlarını transaction içinde kilitleyerek eşzamanlı isteklerde kota ve makine çakışmalarını denetler.
- Yıkama ve kurutma için kullanıcı başına ayrı ayrı aylık dört randevu hakkı vardır; her türde en fazla bir aktif/gelecek randevu bulunabilir.
- Başarılı rezervasyonda altı haneli check-in kodu üretilir ve onay bildirimi kaydedilir.

### Kimlik doğrulama ve erişim

- Kayıt akışında rol istemciden alınmaz; yeni hesaplar `RESIDENT` olur. `ADMIN` işlemleri ayrıca sunucu tarafında yetki kontrolünden geçer.
- Parolalar hash'lenir; oturum çerezleri HttpOnly ve SameSite=Lax, üretimde ayrıca Secure olarak yapılandırılır.
- Başarısız giriş denemeleri sınırlandırılır. Kimlik doğrulama ve rezervasyon işlemlerinde rate limiting uygulanır.

### Randevu yaşam döngüsü, bakım ve bildirimler

- Randevu başlangıcından en az 30 dakika önce iptal edilebilir. Check-in başlangıç saatinden sonraki 15 dakika içinde yapılmazsa no-show işlenir.
- Son 30 günde iki no-show, kullanıcıya yedi günlük rezervasyon kısıtı uygular. Zamanlanmış `/api/cron/no-show` uç noktası Bearer `CRON_SECRET` ile korunur.
- Sakinler arıza kategorisi ve açıklamayla rapor açabilir. Kritik arızada makine rezervasyona kapatılır; ileri tarihli rezervasyonlar uygun alternatif makineye aktarılır veya iptal bildirimiyle sonuçlanır.
- Rezervasyon onayı, 15 dakika kala hatırlatma, kullanım bitişi ve arıza kaynaklı iptal bildirimleri uygulama içindeki bildirim merkezinde gösterilir.

### Ekranlar ve yönetim

- Sakin akışları: `/register`, `/login`, `/dashboard`, `/machines`, `/reservations`, `/my-reservations` ve `/maintenance`.
- Yönetici paneli `/admin`; makine envanteri, bakım kayıtları ve analitik özetleri içerir. Yoğunluk tablosu ve makine raporları CSV olarak dışa aktarılabilir.
- Mobil öncelikli gezinme, erişilebilir durum rozetleri, onay pencereleri ve işlem geri bildirimleri ortak arayüz bileşenleriyle sunulur.

## 3. Hedef Kitle

- **Sakinler (`RESIDENT`):** Yurt, apart veya site çamaşırhanesinde uygun makineyi görüp rezervasyon yapmak, check-in olmak ve arıza bildirmek isteyen kişiler.
- **Yöneticiler (`ADMIN`):** Makine envanterini ve bakım akışını yöneten; kullanım, iptal, no-show ve makine arızalarını takip eden tesis sorumluları.

## 4. Beklenen Kazanımlar

- **Zaman tasarrufu:** Sakin, uygunluk bilgisine uzaktan erişir ve rezervasyonunu çevrimiçi tamamlar.
- **Daha verimli kullanım:** No-show takibi, tampon süreleri ve rezervasyon yönetimi boşta kalan veya çakışan kullanımın azaltılmasına yardımcı olur.
- **Adil erişim:** Aylık tür bazlı kotalar, çakışma kontrolleri ve geçici no-show kısıtları kullanım kurallarını tutarlı uygular.
- **Daha hızlı bakım:** Arıza bildirimleri ve kritik arızada otomatik rezervasyon aktarımı/iptali, sakinlere zamanında bilgi verir.
- **Operasyonel görünürlük:** Yönetici analitiği ve CSV raporları makine kullanımı ile bakım ihtiyacını takip etmeyi kolaylaştırır.

## 5. Yerel Çalıştırma ve Test

Yerel geliştirme için PostgreSQL, `.env` içindeki `DATABASE_URL`, `AUTH_SECRET` ve `CRON_SECRET` gerekir. Kurulum, migration, seed, geliştirme sunucusu ve test komutları [README.md](README.md) dosyasında açıklanmıştır. Seed kullanıcıları yalnızca geliştirme/test içindir; üretim ortamında seed çalıştırılmamalıdır.
