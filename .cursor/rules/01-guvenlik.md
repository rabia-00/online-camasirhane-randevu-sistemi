# AI Geliştirme Kuralı

## Kural 01 — Güvenlik Standartları (`01-guvenlik.md`)

1. **Oturum ve Rol Doğrulaması:**
   - Tüm Server Action'lar ve API Route Handler'lar en başta `auth()` oturum kontrolü yapmalıdır.
   - `ADMIN` yetkisi gerektiren işlemler (makine ekleme, bakım durumu değiştirme, rapor dışa aktarma) sunucu tarafında rol kontrolü yapılmadan kesinlikle çalıştırılmamalıdır.
   - Bir kullanıcı yalnızca kendi `userId` değerine ait randevuları görüntüleyebilir veya iptal edebilir (IDOR koruması).
2. **Girdi Doğrulama ve Sanitizasyon:**
   - İstemciden gelen her form verisi ve parametre sunucu tarafında **Zod `v3.24.1`** şemaları ile doğrulanmalıdır.
   - Kullanıcı ID'si veya rol bilgisi asla istemci formundan güvenilerek alınmamalı, doğrudan sunucu oturumundan okunmalıdır.
3. **Parola ve Oturum Güvenliği:**
   - Parolalar yalnızca `bcryptjs` (en az 10 salt round) ile hash'lenerek saklanmalıdır.
   - Oturum çerezleri `HttpOnly`, `SameSite=Lax` ve üretim ortamında `Secure` bayraklarıyla yapılandırılmalıdır.
4. **Hız Sınırlama (Rate Limiting) ve Hata Yönetimi:**
   - Giriş denemeleri ve randevu oluşturma işlemlerine kullanıcı/IP bazlı rate-limit uygulanmalıdır.
   - Hata mesajlarında veritabanı şeması, SQL detayları veya stack trace bilgisi kullanıcıya sızdırılmamalıdır.
