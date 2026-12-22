# Çamaşırhane Randevu Sistemi

Yurt, apart ve site ortak çamaşırhanelerindeki makine kullanımını adil, çakışmasız ve şeffaf hale getiren full-stack web uygulaması.

## Proje belgeleri

- `PROJE_MAKALESI.md`: problem, çözüm mimarisi, hedef kitle ve kazanımlar.
- `docs/roadmap/README.md`: 15 fazın sırası ve çalışma disiplini.
- `docs/roadmap/faz-01.md` – `faz-15.md`: her faz için ayrı, küçük bağlamlı görev dosyaları.
- `.cursor/rules/`: güvenlik, performans, UX ve arayüz kuralları.

## Teknoloji sürümleri

- Node.js `22.13.0 LTS`, TypeScript `5.7.3`
- Next.js `15.5.31`, React `19.0.0`
- Tailwind CSS `3.4.17`, Shadcn/UI CLI `2.3.0`, Lucide React `0.474.0`
- PostgreSQL `17.12`, Prisma `6.3.1`
- Auth.js `5.0.0-beta.32`, Zod `4.6.7`, bcryptjs `2.4.3`
- Vitest `3.0.4`, ESLint `9.39.5`, Prettier `3.4.2`

## Kurulum

1. Depoyu klonlayın ve proje dizinine girin.
2. `npm install` çalıştırın.
3. `.env.example` dosyasını `.env` olarak kopyalayıp PostgreSQL bağlantısını tanımlayın.
4. `AUTH_SECRET` için güçlü bir değer üretip `.env` dosyasına ekleyin:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
5. `npx prisma migrate dev` ve `npx prisma db seed` çalıştırın.
6. `npm run dev` ile uygulamayı başlatın.

`AUTH_TRUST_HOST=true` yalnızca yerel geliştirme için örnekte etkindir. Üretimde bu ayarı ancak uygulamanın Host başlıklarını doğrulayan güvenilir bir proxy arkasında çalıştığını doğruladıktan sonra kullanın.

## Kimlik doğrulama

- Sakinler `/register` adresinden e-posta, parola, blok ve daire bilgileriyle kayıt olabilir; kayıtlar daima `RESIDENT` rolüyle oluşturulur.
- `/login` girişinde e-posta, parola ve daire bilgileri doğrulanır. Beş başarısız denemeden sonra e-posta başına 15 dakika bekleme uygulanır.
- `/dashboard` oturum açmış sakin ve yöneticilere, `/admin` yalnızca yöneticilere açıktır.
- Oturum çerezleri HttpOnly ve SameSite=Lax olarak ayarlanır; Secure bayrağı yalnızca üretimde etkinleştirilir.

## Geliştirme kuralı

Fazları sırayla ve ayrı AI sohbetlerinde uygulayın. Her fazı yerel ortamda doğrulayın ve GitHub'a gönderin. Bir faz tamamlanmadan sonraki faza başlamayın.

## Klasör hiyerarşisi

```text
.
├── .cursor/rules/       # Güvenlik, performans, UX ve tasarım kuralları
├── docs/roadmap/        # Faz bazlı yol haritası
├── public/              # Statik dosyalar
├── src/app/             # Next.js App Router sayfa ve düzenleri
├── .env.example         # Ortam değişkeni örneği
├── PROJE_MAKALESI.md    # Problem ve çözüm dokümantasyonu
└── README.md            # Proje giriş dokümanı
```
