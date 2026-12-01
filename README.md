# Yıldız Teknik Üniversitesi Maçka Mesleki ve Teknik Anadolu Lisesi • Hazırlık C Portalı

<p align="center">
  <img src="https://i.ibb.co/Q7v8LSGr/ytumackamtal.png" alt="YTÜ Maçka MTAL Logo" width="96" height="96" />
</p>

**Yıldız Teknik Üniversitesi Maçka Mesleki ve Teknik Anadolu Lisesi** Hazırlık C sınıfı için geliştirilmiş; **%100 mobil öncelikli (mobile-first)**, **Supabase RLS + RBAC güvenlikli**, **bulut senkronizasyonlu** ve **çevrimdışı destekli** açık kaynak Progressive Web App (PWA).

---

## Öne Çıkan Özellikler

- **Google OAuth & Zorunlu İlk Kayıt (Onboarding):**
  - Supabase Auth üzerinden Google ile tek tıkla giriş.
  - İlk kez giriş yapan öğrenciler **Ad**, **Soyad** ve **benzersiz Okul Numarası** (`sadece rakam`) alanlarını tamamlamadan portala erişemez.
- **En Üst Düzey Güvenlik (PostgreSQL RLS + Trigger Zorunluluğu):**
  - **Sıfır Gizli Bilgi (Zero Hardcoded Secrets):** Kaynak kodda hiçbir API sırrı, PIN hash'i veya servis anahtarı yer almaz.
  - **KVKK Koruması:** Öğrenciler yalnızca kendi profillerini ve kendi ödev tamamlama kayıtlarını okuyabilir; diğer öğrencilerin verilerine yalnızca aktif yöneticiler (`admin`) erişebilir.
  - **Üç Kademeli Hesap Durumu (`status`):**
    1. `active`: Tam erişim (ödev işaretleme, PDF önizleme/indirme).
    2. `restricted`: Salt-okunur temel erişim (ders programı ve genel duyurular); üstte uyarı bandı gösterilir, ödev işaretleme ve PDF arşivi hem arayüzde hem RLS seviyesinde kapatılır.
    3. `disabled`: Tüm veritabanı okuma/yazma ve Storage erişimi RLS katmanında tamamen kesilir; kullanıcı yalnızca devre dışı ekranını ve çıkış butonunu görür.
  - **Trigger Koruması:** Hiçbir kullanıcı kendi `role` veya `status` değerini API üzerinden yükseltemez; bir `admin` yanlışlıkla kendi hesabını kısıtlayamaz veya devre dışı bırakamaz.
- **Canlı Ders Programı & Durum Kartı:**
  - Şu anki ders, öğretmen, derslik/laboratuvar (`Kat1 - 410`, `Yazılım 2 Lab`, `Spor Salonu`), teneffüse/öğle arasına kalan saniyelik geri sayım ve sıradaki ders önizlemesi.
  - Mobilde gün sekmeli (`Pzt`–`Cum`, bugün otomatik seçili) kart görünümü; masaüstünde Çarşamba 1–4. ders `Yazılım 2 Lab` birleşik bloğunu koruyan modern tablo.
- **Sayaçlar & Dönem İlerlemesi (`2027-06-25`):**
  - Kapanışa Kalan Gün, hafta sonları ve `holidays` tablosundaki resmi tatiller düşülerek hesaplanan **Net Okul Günü**, Yaklaşan Tatil/Sınav sayacı ve **Dönem İlerleme Çubuğu (%)**.
- **Akıllı Takvim & Bulut Ödev Senkronizasyonu:**
  - İleri/geri hafta geçişli 2 haftalık interaktif takvim, gün bazlı filtreleme, kalan gün rozetleri (`Bugün`, `Yarın`, `3 gün kaldı`) ve cihazlar arası senkronize ödev tamamlama (`user_task_completions`).
- **Güvenli Ders PDF Arşivi:**
  - `Tümü`, `İngilizce`, `Bilgisayar`, `Matematik`, `Edebiyat`, `Almanca`, `Diğer` filtreleri ve anlık arama.
  - Özel (`private`) Supabase Storage `pdfs` kovasına `%PDF-` sihirli bayt doğrulamalı yükleme (maks. 15 MB) veya harici `https://` bağlantı desteği + kum havuzlu (`sandbox`) tam ekran uygulama içi önizleme.
- **Supabase Realtime & Çevrimdışı PWA:**
  - Yeni duyuru, ödev, etkinlik, tatil veya PDF eklendiğinde canlı bildirim (toast) ve anlık güncelleme.
  - İnternet kesildiğinde kullanıcıya özel önbellekten okunabilir çevrimdışı mod ve sabit mobil alt menü (`env(safe-area-inset-bottom)` destekli).

---

## Teknoloji Yığını

- **Frontend:** React 19, Vite 8, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & Güvenlik:** Supabase (PostgreSQL, Row Level Security, Triggers, Auth Google OAuth, Private Storage, Realtime)
- **Doğrulama:** Zod (İstemci + PostgreSQL `CHECK` kısıtları)

---

## Hızlı Kurulum (Adım Adım)

### 1. Depoyu Klonlayın ve Bağımlılıkları Yükleyin

```bash
git clone https://github.com/eypensare/hazirlik-c.git
cd hazirlik-c
npm install
```

### 2. Supabase Projesini ve Veritabanı Şemasını Kurun

1. [Supabase Dashboard](https://supabase.com/dashboard) üzerinden yeni bir proje oluşturun.
2. Sol menüden **SQL Editor** → **New Query** ekranını açın.
3. Bu depodaki [`supabase/schema.sql`](./supabase/schema.sql) dosyasının **tüm içeriğini** yapıştırıp **Run** butonuna tıklayın.
   - Bu işlem tüm tabloları, RLS politikalarını, güvenlik trigger'larını, özel `pdfs` Storage bucket'ını (`application/pdf`, maks. 15 MB), Realtime yayınlarını ve 2026–2027 resmi tatil takvimini otomatik oluşturur.

### 3. Google OAuth Entegrasyonunu Yapılandırın

1. [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services** → **Credentials** bölümüne gidin.
2. **OAuth consent screen** bilgilerini doldurun (Uygulama adı: `YTÜ Maçka MTAL Hazırlık C Portalı`).
3. **Create Credentials** → **OAuth client ID** → **Web application** seçin:
   - **Authorized JavaScript origins:**
     - `http://localhost:5173`
     - Canlı alan adınız (örn. `https://hazirlikc.ornek.com`)
   - **Authorized redirect URIs:**
     - Supabase projenizin Callback adresi: `https://<PROJE_ID>.supabase.co/auth/v1/callback`
4. Oluşan **Client ID** ve **Client Secret** değerlerini kopyalayın.
5. Supabase Dashboard → **Authentication** → **Providers** → **Google** bölümünü etkinleştirip **Client ID** ve **Client Secret** değerlerini kaydedin.
6. Supabase Dashboard → **Authentication** → **URL Configuration** bölümünde:
   - **Site URL:** `https://eypensare.github.io/hazirlik-c/` (yerel geliştirme için `http://localhost:5173`)
   - **Redirect URLs:**
     - `https://eypensare.github.io/hazirlik-c/**`
     - `http://localhost:5173/**`

### 4. Ortam Değişkenlerini (`.env`) Ayarlayın

`.env.example` dosyasını `.env` olarak kopyalayın:

```bash
cp .env.example .env
```

Supabase Dashboard → **Project Settings** → **API** sayfasındaki `Project URL` ve `anon public` anahtarını `.env` dosyasına yazın:

```env
VITE_SUPABASE_URL=https://PROJE_KIMLIGINIZ.supabase.co
VITE_SUPABASE_ANON_KEY=SUPABASE_PUBLIC_ANON_KEY_DEGERINIZ
```

> **Kritik Güvenlik Uyarısı:** `service_role` gizli anahtarını **kesinlikle** `.env` veya herhangi bir frontend (`VITE_*`) değişkenine yazmayın!

### 5. İlk Sınıf Yöneticisini (`admin`) Atayın

1. Uygulamayı çalıştırın (`npm run dev`), Google hesabınızla giriş yapın ve **Onboarding** (Ad, Soyad, Okul No) adımını tamamlayın.
2. Ardından Supabase **SQL Editor** ekranında şu sorguyu kendi e-posta adresinizle çalıştırın:

```sql
update public.profiles
set role = 'admin', status = 'active'
where email = 'sizin-google-adresiniz@gmail.com';
```

Artık alt/üst menüde **Yönetim** sekmesi açılacak; buradan diğer öğrencileri görüntüleyebilir, durumlarını yönetebilir veya yeni yöneticiler atayabilirsiniz.

---

## GitHub Pages Otomatik Dağıtım (GitHub Actions)

Depoda bulunan [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) iş akışı, `main` dalına yapılan her `push` işleminde uygulamayı derleyip `https://eypensare.github.io/hazirlik-c/` adresinde otomatik yayınlar.

1. **GitHub Pages Kaynağını Aktifleştirin:**
   - GitHub deponuzda **Settings → Pages** sekmesine gidin.
   - **Build and deployment → Source** açılır menüsünden **GitHub Actions** seçeneğini işaretleyin.
2. **GitHub Actions Gizli Değişkenlerini (`Secrets`) Ekleyin:**
   - **Settings → Secrets and variables → Actions → New repository secret** adımlarını izleyin ve şu iki değişkeni ekleyin:
     - `VITE_SUPABASE_URL`: Supabase proje URL'iniz (`https://<PROJE_ID>.supabase.co`)
     - `VITE_SUPABASE_ANON_KEY`: Supabase `anon` (public) anahtarınız
3. **Yayınlama:**
   - `main` dalına yeni bir commit gönderdiğinizde veya **Actions → GitHub Pages Dağıtımı → Run workflow** butonuna tıkladığınızda derleme ve dağıtım otomatik tamamlanır.

---

## Geliştirme ve Doğrulama Komutları

```bash
# Yerel geliştirme sunucusunu başlat
npm run dev

# Birim ve güvenlik doğrulama testlerini çalıştır
npm test

# TypeScript kontrolü ve üretim (production) derlemesi
npm run build

# Üretim derlemesini yerel olarak önizle
npm run preview
```

---

## Güvenlik

Güvenlik mimarisi detayları ve sorumlu bildirim (Responsible Disclosure) süreci için [`SECURITY.md`](./SECURITY.md) dosyasını inceleyebilirsiniz.

## Lisans

Bu proje **MIT Lisansı** altında açık kaynak olarak lisanslanmıştır. Detaylar için [`LICENSE`](./LICENSE) dosyasına bakınız.
