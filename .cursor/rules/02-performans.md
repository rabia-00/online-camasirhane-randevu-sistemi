# AI Geliştirme Kuralı

## Kural 02 — Performans ve Hız (`02-performans.md`)

1. **Veritabanı Sorgu Optimizasyonu:**
   - `Reservation` tablosunda `(machineId, startTime, endTime)` ve `(userId, status)` alanları üzerinde bileşik indeksler (`@@index`) tanımlanmalıdır.
   - N+1 sorgu problemine yol açacak döngü içi veritabanı çağrılarından kaçınılmalı, ilişkili veriler `include` veya `select` ile tek sorguda çekilmelidir.
2. **Atomik İşlemler ve Veri Bütünlüğü:**
   - Randevu oluşturma ve iptal işlemleri, gereksiz tablo kilitlemeleri oluşturmadan kısa ömürlü Prisma `$transaction` blokları içinde yürütülmelidir.
3. **Sunucu Bileşenleri ve Önbellekleme:**
   - Veri okuma işlemleri varsayılan olarak React Server Components (RSC) üzerinde yapılmalıdır.
   - Makine listesi ve yönetici istatistikleri gibi sık okunan veriler uygun önbellek etiketleriyle (`revalidateTag` / `revalidatePath`) güncellenmelidir.
4. **İstemci Paket Boyutu (Bundle Size):**
   - Ağır kütüphaneler yalnızca ihtiyaç duyulan bileşenlerde kullanılmalı, gereksiz `"use client"` direktifleriyle istemci JavaScript yükü şişirilmemelidir.
