# Çamaşırhane Randevu Sistemi

Yurt, apart ve site ortak çamaşırhanelerindeki makine kullanımını adil, çakışmasız ve şeffaf hale getiren full-stack web uygulaması.

## Özellikler

- E-posta, parola ve daire bilgileriyle kayıt/giriş; sakin ve yönetici rolleri.
- Makine envanteri, kapasite, program süresi ve durum bilgileri.
- İstanbul saat dilimine göre 07:00–23:00 çalışma saatleri, 15 dakikalık slot ve tampon süreleriyle rezervasyon.
- Atomik rezervasyon oluşturma, haftalık kota, çakışma ve ceza kontrolleri.
- Randevu iptali, 6 haneli check-in kodu ve no-show işleme.
- Arıza bildirimi; kritik arızada makineyi kapatma ve ileri tarihli rezervasyonları aktarma/iptal etme.
- Randevu, hatırlatma, bitiş ve arıza iptali bildirimleri.
- Yönetici analitiği, makine/arıza raporları ve CSV dışa aktarma.
- Giriş ve randevu işlemlerinde rate limiting; API ve cron uç noktalarında yetkilendirme.

## Teknoloji

- Node.js 22 LTS, npm; TypeScript `5.7.3`
- Next.js `15.5.31`, React `19.3.1`
- Tailwind CSS `3.4.17`, Radix UI, Lucide React `0.474.0`
- PostgreSQL `17` (yerel örnek), Prisma `6.3.1`
- Auth.js `5.0.0-beta.32`, Zod `4.6.7`, bcryptjs `2.4.3`
- Vitest `4.1.12`, ESLint `9.39.5`, Prettier `3.4.2`

Bağımlılık kilidi `package-lock.json` dosyasındadır. Bu fazın yerel doğrulamasında Node.js `v26.15.1` ve npm `11.21.3` kullanılmıştır.

## Yerel kurulum

1. Node.js ve PostgreSQL'i kurup PostgreSQL servisini başlatın. `.env.example` varsayılanı `localhost:5432` üzerindeki `camasirhane` veritabanıdır.
2. Depoyu klonlayıp proje dizinine geçin.
3. Bağımlılıkları kilit dosyasından yükleyin:

   ```sh
   npm ci
   ```

4. `.env.example` dosyasını `.env` olarak kopyalayın. `DATABASE_URL` değerini yerel PostgreSQL ayarlarınıza göre düzenleyin; `AUTH_SECRET` ve `CRON_SECRET` için birbirinden farklı, güçlü rastgele değerler üretin:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

5. Şemayı uygulayın ve geliştirme test verilerini yükleyin:

   ```sh
   npx prisma migrate dev
   npx prisma db seed
   ```

6. Geliştirme sunucusunu başlatın:

   ```sh
   npm run dev
   ```

Uygulama varsayılan olarak `http://localhost:3000` adresinde açılır. Seed hesapları yalnızca yerel geliştirme içindir: `admin@camasirhane.local` / `Admin!2026` ve `sakin@camasirhane.local` / `Sakin!2026`. Üretim ortamında seed komutunu çalıştırmayın ve bu test parolalarını kullanmayın. `AUTH_TRUST_HOST=true` yalnızca yerel geliştirme içindir.

## Ekran akışları

- `/register` ve `/login`: sakin kaydı ve giriş. Kayıtlar sunucu tarafında `RESIDENT` rolüyle oluşturulur.
- `/dashboard`: oturum açmış kullanıcının başlangıç ekranı.
- `/machines`: makine envanteri ve durumları.
- `/reservations`: tarih/makine seçimi ve uygun zaman diliminden rezervasyon oluşturma.
- `/my-reservations`: yaklaşan, aktif ve geçmiş rezervasyonlar; iptal, check-in ve kalan süre.
- `/maintenance`: sakinlerin arıza bildirimi.
- `/admin`: yalnızca yöneticilere açık envanter, arıza yönetimi ve analitik paneli.
- `/api/cron/no-show`: `CRON_SECRET` ile Bearer token doğrulaması yapan zamanlanmış no-show ve bildirim işleyicisi.

Oturum çerezleri HttpOnly ve SameSite=Lax olarak ayarlanır; Secure bayrağı yalnızca üretimde etkindir. Girişte beş başarısız denemeden sonra e-posta anahtarı başına 15 dakika bekleme uygulanır. Randevu başlangıcından 30 dakika öncesine kadar iptal mümkündür; check-in başlangıç saatinden sonraki 15 dakika içinde yapılmalıdır. 30 günde iki no-show, 7 günlük rezervasyon kısıtı doğurur.

## Doğrulama komutları

```sh
npm run lint
npm test
npm run test:unit
npm run test:integration
npm run build
```

`npm run test:integration` ve `npm run build` için `.env` ile erişilebilir bir PostgreSQL veritabanı gerekir. Testlerde belirli saat dilimleri ve fixture verileri kullanılır; tarayıcıdan manuel akış doğrulaması ayrıca yapılmalıdır.

## Proje belgeleri

- [PROJE_MAKALESI.md](PROJE_MAKALESI.md): problem, mimari, kullanıcı akışları ve kazanımlar.
- [docs/roadmap/README.md](docs/roadmap/README.md): 15 fazın sırası ve çalışma disiplini.
- [docs/roadmap/](docs/roadmap/): faz bazlı görev ve tamamlanma ölçütleri.
- `.cursor/rules/`: güvenlik, performans, UX ve arayüz geliştirme kuralları.

## Klasör yapısı

```text
.
├── docs/roadmap/        # Faz bazlı yol haritası
├── prisma/              # Şema, migration'lar ve seed verileri
├── public/              # Statik dosyalar
├── src/app/             # Next.js App Router sayfaları ve API uçları
├── src/components/      # Paylaşılan arayüz bileşenleri
├── src/lib/             # Rezervasyon, uygunluk, bakım ve analitik servisleri
├── PROJE_MAKALESI.md    # Mimari ve proje makalesi
└── README.md            # Kurulum ve kullanım
```
