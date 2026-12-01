# Güvenlik Politikası (Security Policy)

**Yıldız Teknik Üniversitesi Maçka Mesleki ve Teknik Anadolu Lisesi — Hazırlık C Portalı**, öğrenci kişisel verilerini (KVKK) ve sınıf içeriklerini en üst düzeyde korumak üzere **Sıfır Güven (Zero-Trust)** ve **Derinlemesine Savunma (Defense-in-Depth)** ilkeleriyle geliştirilmiştir.

## Desteklenen Sürümler

| Sürüm | Güvenlik Güncellemeleri |
| ----- | ----------------------- |
| 1.x   | :white_check_mark: Aktif olarak desteklenmektedir |

## Güvenlik Mimarisi Özeti

1. **Sıfır Gömülü Gizli Bilgi (Zero Hardcoded Secrets):**
   - Kaynak kodda hiçbir API anahtarı, PIN hash'i, erişim jetonu veya sunucu sırrı bulunmaz.
   - İstemci yalnızca genel `VITE_SUPABASE_URL` ve RLS korumalı `VITE_SUPABASE_ANON_KEY` değişkenlerini okur; `service_role` anahtarı hiçbir koşulda istemciye dahil edilmez.

2. **PostgreSQL Row Level Security (RLS) & Trigger Zorunluluğu:**
   - Tüm tablolar (`profiles`, `announcements`, `tasks`, `events`, `holidays`, `pdfs`, `user_task_completions`) `ENABLE ROW LEVEL SECURITY` ve `FORCE ROW LEVEL SECURITY` ile korunur.
   - **KVKK Koruması:** Normal öğrenciler diğer öğrencilerin ad, soyad, e-posta veya okul numarası verilerini okuyamaz (`auth.uid() = id`); tüm öğrenci listesine yalnızca aktif yöneticiler (`role = 'admin' AND status = 'active'`) erişebilir.
   - **Onboarding Kilidi:** Zorunlu ilk kayıt bilgilerini (`first_name`, `last_name`, `school_number`) tamamlamamış hesaplar veritabanı seviyesinde portal tablolarına erişemez.
   - **Rol & Durum Manipülasyonu Engeli:** `protect_profile_privileged_fields()` `BEFORE INSERT OR UPDATE` trigger'ı sayesinde hiçbir kullanıcı API üzerinden kendi `role` veya `status` değerini değiştiremez; ayrıca bir `admin` kendi hesabını yanlışlıkla veya API çağrısıyla devre dışı bırakamaz / kısıtlayamaz.
   - **Hesap Durumu İzolasyonu:**
     - `disabled`: Veritabanındaki tüm portal tablolarına ve Storage dosyalarına erişimi RLS seviyesinde tamamen kesilir.
     - `restricted`: Yalnızca genel duyuru ve takvim/ders bilgilerini salt-okunur görebilir; ödev işaretleme (`user_task_completions`) ve PDF arşivi (`pdfs` + `storage.objects`) erişimi RLS seviyesinde kapatılır.

3. **Dosya ve Bağlantı Güvenliği:**
   - Supabase Storage `pdfs` bucket'ı **özel (`public = false`)** olarak yapılandırılmıştır; yalnızca `application/pdf` MIME türü ve maksimum **15 MB** dosya boyutuna izin verilir. Yükleme ve silme yalnızca aktif `admin` yetkisine açıktır; indirme/önizleme yalnızca aktif hesaplara kısa ömürlü imzalı URL (Signed URL) ile sunulur.
   - Tüm harici URL alanları hem istemcide **Zod** ile hem de PostgreSQL'de `CHECK (file_url ~ '^https://...')` kısıtı ile doğrulanır (`javascript:`, `data:`, `http:` protokolleri reddedilir).

4. **İçerik Güvenlik Politikası (CSP) & Tarayıcı Korumaları:**
   - Uygulama sıkı bir `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` ve kum havuzlu (`sandbox`) önizleme katmanlarıyla çalışır.

## Güvenlik Açığı Bildirimi (Responsible Disclosure)

Bir güvenlik açığı tespit ederseniz lütfen **herkese açık bir GitHub Issue açmayın**. Bunun yerine depo sahibine GitHub Security Advisories ("Report a vulnerability") özelliği üzerinden veya doğrudan proje sorumlusuyla iletişime geçerek bildirimde bulunun:

- Bildiriminiz en geç **48 saat** içinde incelenir.
- Doğrulanan bulgular için yama hazırlanıp yayınlandıktan sonra sorumlu bildirimde bulunan araştırmacıya teşekkür notu eklenir.
