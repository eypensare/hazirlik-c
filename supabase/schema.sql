-- ============================================================================
-- Yıldız Teknik Üniversitesi Maçka Mesleki ve Teknik Anadolu Lisesi
-- Hazırlık C Sınıf Portalı — Tam Kapsamlı PostgreSQL + RLS + Storage Şeması
-- Lisans: MIT | Güvenlik Seviyesi: Zero-Trust RBAC + Zorunlu RLS
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLOLAR & VERİ BÜTÜNLÜĞÜ KISITLARI (CHECK CONSTRAINTS)
-- ----------------------------------------------------------------------------

-- 1.1 Kullanıcı Profilleri (Google OAuth + Zorunlu Onboarding + RBAC)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (char_length(btrim(email)) between 3 and 254),
  first_name text check (
    first_name is null
    or (char_length(btrim(first_name)) between 2 and 50 and first_name !~ '[<>]')
  ),
  last_name text check (
    last_name is null
    or (char_length(btrim(last_name)) between 2 and 50 and last_name !~ '[<>]')
  ),
  school_number text unique check (
    school_number is null
    or school_number ~ '^[0-9]{1,10}$'
  ),
  role text not null default 'student' check (role in ('student', 'admin')),
  status text not null default 'active' check (status in ('active', 'restricted', 'disabled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_onboarding_atomic_chk check (
    (first_name is null and last_name is null and school_number is null)
    or (first_name is not null and last_name is not null and school_number is not null)
  )
);

create index if not exists idx_profiles_role_status on public.profiles(role, status);
create index if not exists idx_profiles_school_number on public.profiles(school_number);

-- 1.2 Sınıf Duyuruları
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  content text not null check (
    char_length(btrim(content)) between 1 and 280
    and content !~ '[<>]'
  ),
  is_active boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_announcements_active_updated on public.announcements(is_active, updated_at desc);

-- 1.3 Ödevler (Tasks)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (
    char_length(btrim(title)) between 1 and 120
    and title !~ '[<>]'
  ),
  description text not null default '' check (
    char_length(description) <= 500
    and description !~ '[<>]'
  ),
  subject text not null default 'OTHER' check (
    subject in ('MAIN', 'BILGH', 'MATH', 'TDEH', 'ALMANCA', 'OTHER')
  ),
  start_date date not null,
  end_date date not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tasks_date_order_chk check (end_date >= start_date)
);

create index if not exists idx_tasks_dates on public.tasks(start_date, end_date);

-- 1.4 Etkinlikler & Sınavlar (Events)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (
    char_length(btrim(title)) between 1 and 120
    and title !~ '[<>]'
  ),
  description text not null default '' check (
    char_length(description) <= 500
    and description !~ '[<>]'
  ),
  start_date date not null,
  end_date date not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_date_order_chk check (end_date >= start_date)
);

create index if not exists idx_events_dates on public.events(start_date, end_date);

-- 1.5 Resmi Tatiller & Ara Tatiller (Holidays — Net Okul Gününden Düşülür)
create table if not exists public.holidays (
  id uuid primary key default gen_random_uuid(),
  title text not null check (
    char_length(btrim(title)) between 1 and 120
    and title !~ '[<>]'
  ),
  description text not null default '' check (
    char_length(description) <= 500
    and description !~ '[<>]'
  ),
  start_date date not null,
  end_date date not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint holidays_date_order_chk check (end_date >= start_date)
);

create index if not exists idx_holidays_dates on public.holidays(start_date, end_date);

-- 1.6 Ders PDF'leri & Çalışma Arşivi
create table if not exists public.pdfs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (
    char_length(btrim(title)) between 1 and 140
    and title !~ '[<>]'
  ),
  description text not null default '' check (
    char_length(description) <= 400
    and description !~ '[<>]'
  ),
  subject text not null check (
    subject in ('MAIN', 'BILGH', 'MATH', 'TDEH', 'ALMANCA', 'OTHER')
  ),
  file_url text not null check (
    char_length(file_url) <= 2048
    and file_url ~ '^https://[^\s<>"'']+$'
  ),
  storage_path text check (
    storage_path is null
    or (
      char_length(storage_path) between 5 and 512
      and storage_path ~ '^[A-Za-z0-9_./-]+$'
      and storage_path not like '%..%'
      and lower(storage_path) like '%.pdf'
    )
  ),
  file_size_bytes bigint check (
    file_size_bytes is null
    or (file_size_bytes > 0 and file_size_bytes <= 15728640)
  ),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pdfs_subject_created on public.pdfs(subject, created_at desc);

-- 1.7 Kişisel Ödev Tamamlama Kayıtları (Bulut Senkronizasyonu)
create table if not exists public.user_task_completions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  task_id uuid not null references public.tasks(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

create index if not exists idx_user_task_completions_user on public.user_task_completions(user_id);

-- ----------------------------------------------------------------------------
-- 2. YARDIMCI GÜVENLİK FONKSİYONLARI (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

-- Aktif ve onboarding tamamlamış yönetici kontrolü
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.status = 'active'
      and p.first_name is not null
      and p.last_name is not null
      and p.school_number is not null
  );
$$;

-- Aktif ve onboarding tamamlamış kullanıcı kontrolü (tam öğrenci/yönetici erişimi)
create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and p.first_name is not null
      and p.last_name is not null
      and p.school_number is not null
  );
$$;

-- Salt-okunur temel bilgilere erişebilen kullanıcı kontrolü ('active' veya 'restricted', onboarding tamamlanmış)
-- Not: 'disabled' veya onboarding tamamlamamış hesaplar FALSE döner!
create or replace function public.is_readable_portal_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status in ('active', 'restricted')
      and p.first_name is not null
      and p.last_name is not null
      and p.school_number is not null
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_active_user() from public;
revoke all on function public.is_readable_portal_user() from public;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.is_readable_portal_user() to authenticated;

-- ----------------------------------------------------------------------------
-- 3. GÜVENLİK VE ZAMAN DAMGASI TRIGGER'LARI
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Yeni Google OAuth kullanıcısı oluştuğunda otomatik profil iskeleti oluştur
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, role, status)
  values (
    new.id,
    coalesce(nullif(btrim(new.email), ''), 'kullanici@ytumackamtal.local'),
    'student',
    'active'
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- KRİTİK GÜVENLİK TRIGGER'I:
-- 1) Kullanıcıların kendi `role` veya `status` sütunlarını manipüle etmesini engeller.
-- 2) Yöneticinin (`admin`) kendi kendini devre dışı bırakmasını, kısıtlamasını veya yetkisini düşürmesini engeller.
-- 3) Kısıtlı (`restricted`) veya devre dışı (`disabled`) hesapların profil güncellemesini engeller.
-- 4) Onboarding tamamlandıktan sonra öğrencinin okul numarasını değiştirmesini engeller.
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Metin alanlarını temizle
  if new.first_name is not null then
    new.first_name := btrim(new.first_name);
  end if;
  if new.last_name is not null then
    new.last_name := btrim(new.last_name);
  end if;
  if new.school_number is not null then
    new.school_number := btrim(new.school_number);
  end if;

  new.updated_at := now();

  -- Supabase SQL Editor / postgres yönetici oturumu (auth.uid() null iken ilk admin ataması için)
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.id <> auth.uid() then
      raise exception 'Yetkisiz işlem: Yalnızca kendi profil kaydınızı oluşturabilirsiniz.';
    end if;
    new.role := 'student';
    new.status := 'active';
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id then
      raise exception 'Güvenlik ihlali: Kullanıcı kimliği (id) değiştirilemez.';
    end if;

    if public.is_admin() then
      -- Admin kendi kendini devre dışı bırakamaz, kısıtlayamaz veya admin yetkisini kaldıramaz
      if old.id = auth.uid() and (new.status <> 'active' or new.role <> 'admin') then
        raise exception 'Güvenlik kuralı: Yönetici kendi hesabını devre dışı bırakamaz, kısıtlayamaz veya yönetici yetkisini kaldıramaz.';
      end if;

      if new.email is distinct from old.email then
        raise exception 'E-posta adresi doğrudan değiştirilemez.';
      end if;

      return new;
    end if;

    -- Yönetici olmayan normal kullanıcılar:
    if old.id <> auth.uid() then
      raise exception 'Yetkisiz işlem: Başka bir kullanıcının profilini düzenleyemezsiniz.';
    end if;

    if old.status <> 'active' then
      raise exception 'Hesabınız yönetici tarafından kısıtlandığı veya devre dışı bırakıldığı için profil değişikliği yapılamaz.';
    end if;

    if new.role is distinct from old.role or new.status is distinct from old.status then
      raise exception 'Güvenlik ihlali: Rol ve hesap durumu yalnızca yöneticiler tarafından değiştirilebilir.';
    end if;

    if new.email is distinct from old.email then
      raise exception 'Güvenlik ihlali: E-posta adresi değiştirilemez.';
    end if;

    if old.school_number is not null then
      if new.first_name is null or new.last_name is null or new.school_number is null then
        raise exception 'Tamamlanmış kayıt bilgileri silinemez.';
      end if;
      if new.school_number is distinct from old.school_number then
        raise exception 'Okul numarası kayıt sonrasında yalnızca sınıf yöneticisi tarafından değiştirilebilir.';
      end if;
    end if;

    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profiles on public.profiles;
create trigger trg_protect_profiles
  before insert or update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

drop trigger if exists trg_announcements_updated_at on public.announcements;
create trigger trg_announcements_updated_at
  before update on public.announcements
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

drop trigger if exists trg_holidays_updated_at on public.holidays;
create trigger trg_holidays_updated_at
  before update on public.holidays
  for each row execute function public.set_updated_at();

drop trigger if exists trg_pdfs_updated_at on public.pdfs;
create trigger trg_pdfs_updated_at
  before update on public.pdfs
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) POLİTİKALARI
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

alter table public.announcements enable row level security;
alter table public.announcements force row level security;

alter table public.tasks enable row level security;
alter table public.tasks force row level security;

alter table public.events enable row level security;
alter table public.events force row level security;

alter table public.holidays enable row level security;
alter table public.holidays force row level security;

alter table public.pdfs enable row level security;
alter table public.pdfs force row level security;

alter table public.user_task_completions enable row level security;
alter table public.user_task_completions force row level security;

-- 4.1 PROFILES:
-- Kullanıcı yalnızca kendi profilini okuyabilir (KVKK koruması; 'disabled' kullanıcı da kendi durumunu görüp çıkış ekranına yönlendirilir).
-- Aktif 'admin' tüm profilleri okuyabilir ve moderasyon yapabilir.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and role = 'student'
    and status = 'active'
  );

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles
  for update
  to authenticated
  using (
    (auth.uid() = id and status = 'active')
    or public.is_admin()
  )
  with check (
    (auth.uid() = id and status = 'active')
    or public.is_admin()
  );

-- 4.2 ANNOUNCEMENTS:
-- Okuma: Onboarding tamamlamış 'active' ve 'restricted' hesaplar ('disabled' ve 'anon' tamamen engelli)
-- Yazma (CRUD): Yalnızca aktif 'admin'
drop policy if exists "announcements_select_portal_users" on public.announcements;
create policy "announcements_select_portal_users"
  on public.announcements
  for select
  to authenticated
  using (public.is_readable_portal_user());

drop policy if exists "announcements_insert_admin" on public.announcements;
create policy "announcements_insert_admin"
  on public.announcements
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "announcements_update_admin" on public.announcements;
create policy "announcements_update_admin"
  on public.announcements
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "announcements_delete_admin" on public.announcements;
create policy "announcements_delete_admin"
  on public.announcements
  for delete
  to authenticated
  using (public.is_admin());

-- 4.3 TASKS (Ödevler):
-- Okuma: Onboarding tamamlamış 'active' ve 'restricted' hesaplar (salt-okunur takvim bilgisi; 'disabled' engelli)
-- Yazma (CRUD): Yalnızca aktif 'admin'
drop policy if exists "tasks_select_portal_users" on public.tasks;
create policy "tasks_select_portal_users"
  on public.tasks
  for select
  to authenticated
  using (public.is_readable_portal_user());

drop policy if exists "tasks_insert_admin" on public.tasks;
create policy "tasks_insert_admin"
  on public.tasks
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "tasks_update_admin" on public.tasks;
create policy "tasks_update_admin"
  on public.tasks
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "tasks_delete_admin" on public.tasks;
create policy "tasks_delete_admin"
  on public.tasks
  for delete
  to authenticated
  using (public.is_admin());

-- 4.4 EVENTS (Etkinlikler & Sınavlar):
drop policy if exists "events_select_portal_users" on public.events;
create policy "events_select_portal_users"
  on public.events
  for select
  to authenticated
  using (public.is_readable_portal_user());

drop policy if exists "events_insert_admin" on public.events;
create policy "events_insert_admin"
  on public.events
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "events_update_admin" on public.events;
create policy "events_update_admin"
  on public.events
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "events_delete_admin" on public.events;
create policy "events_delete_admin"
  on public.events
  for delete
  to authenticated
  using (public.is_admin());

-- 4.5 HOLIDAYS (Tatiller & Resmi Günler):
drop policy if exists "holidays_select_portal_users" on public.holidays;
create policy "holidays_select_portal_users"
  on public.holidays
  for select
  to authenticated
  using (public.is_readable_portal_user());

drop policy if exists "holidays_insert_admin" on public.holidays;
create policy "holidays_insert_admin"
  on public.holidays
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "holidays_update_admin" on public.holidays;
create policy "holidays_update_admin"
  on public.holidays
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "holidays_delete_admin" on public.holidays;
create policy "holidays_delete_admin"
  on public.holidays
  for delete
  to authenticated
  using (public.is_admin());

-- 4.6 PDFS (Ders PDF Arşivi):
-- GÜVENLİK: 'restricted' ve 'disabled' hesaplar PDF arşivini okuyamaz / indiremez!
-- Yalnızca 'active' ve onboarding tamamlamış kullanıcılar erişebilir.
drop policy if exists "pdfs_select_active_users_only" on public.pdfs;
create policy "pdfs_select_active_users_only"
  on public.pdfs
  for select
  to authenticated
  using (public.is_active_user());

drop policy if exists "pdfs_insert_admin" on public.pdfs;
create policy "pdfs_insert_admin"
  on public.pdfs
  for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "pdfs_update_admin" on public.pdfs;
create policy "pdfs_update_admin"
  on public.pdfs
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "pdfs_delete_admin" on public.pdfs;
create policy "pdfs_delete_admin"
  on public.pdfs
  for delete
  to authenticated
  using (public.is_admin());

-- 4.7 USER_TASK_COMPLETIONS (Kişisel Ödev İşaretleme):
-- GÜVENLİK: Yalnızca 'active' hesaplar kendi ödev tamamlamalarını okuyup işaretleyebilir ('restricted' ve 'disabled' engelli).
drop policy if exists "completions_select_own_active" on public.user_task_completions;
create policy "completions_select_own_active"
  on public.user_task_completions
  for select
  to authenticated
  using (auth.uid() = user_id and public.is_active_user());

drop policy if exists "completions_insert_own_active" on public.user_task_completions;
create policy "completions_insert_own_active"
  on public.user_task_completions
  for insert
  to authenticated
  with check (auth.uid() = user_id and public.is_active_user());

drop policy if exists "completions_delete_own_active" on public.user_task_completions;
create policy "completions_delete_own_active"
  on public.user_task_completions
  for delete
  to authenticated
  using (auth.uid() = user_id and public.is_active_user());

-- ----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE (`pdfs` BUCKET — ÖZEL BUCKET + SADECE PDF + MAKS 15 MB)
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pdfs',
  'pdfs',
  false,
  15728640, -- 15 MB (15 * 1024 * 1024 bayt)
  array['application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 15728640,
      allowed_mime_types = array['application/pdf'];

drop policy if exists "pdfs_bucket_select_active_users" on storage.objects;
create policy "pdfs_bucket_select_active_users"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'pdfs'
    and public.is_active_user()
  );

drop policy if exists "pdfs_bucket_insert_admin_only" on storage.objects;
create policy "pdfs_bucket_insert_admin_only"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'pdfs'
    and public.is_admin()
    and lower(storage.extension(name)) = 'pdf'
  );

drop policy if exists "pdfs_bucket_update_admin_only" on storage.objects;
create policy "pdfs_bucket_update_admin_only"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'pdfs'
    and public.is_admin()
  )
  with check (
    bucket_id = 'pdfs'
    and public.is_admin()
    and lower(storage.extension(name)) = 'pdf'
  );

drop policy if exists "pdfs_bucket_delete_admin_only" on storage.objects;
create policy "pdfs_bucket_delete_admin_only"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'pdfs'
    and public.is_admin()
  );

-- ----------------------------------------------------------------------------
-- 6. SUPABASE REALTIME YAYIN YAPILANDIRMASI
-- ----------------------------------------------------------------------------

do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array['profiles', 'announcements', 'tasks', 'events', 'holidays', 'pdfs']
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = tbl
      ) then
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      end if;
    end loop;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. VARSAYILAN DUYURU VE 2026-2027 AKADEMİK TAKVİM TATİL VERİLERİ (İDEMPOTENT)
-- ----------------------------------------------------------------------------

insert into public.announcements (content, is_active)
select
  'Hoş geldiniz! Yıldız Teknik Üniversitesi Maçka Mesleki ve Teknik Anadolu Lisesi Hazırlık C Portalı üzerinden canlı ders programını, ödevleri ve ders PDF arşivini takip edebilirsiniz.',
  true
where not exists (select 1 from public.announcements);

insert into public.holidays (title, description, start_date, end_date)
select v.title, v.description, v.start_date::date, v.end_date::date
from (
  values
    ('Cumhuriyet Bayramı', '29 Ekim Resmi Tatili', '2026-10-29', '2026-10-29'),
    ('1. Dönem Ara Tatili', 'MEB Güz Dönemi Ara Tatili', '2026-11-16', '2026-11-20'),
    ('Yılbaşı Tatili', 'Resmi Tatil', '2027-01-01', '2027-01-01'),
    ('Yarıyıl (Sömestr) Tatili', '15 Tatil Dönem Arası', '2027-01-18', '2027-01-29'),
    ('Ramazan Bayramı & 2. Dönem Ara Tatili', 'Bayram ve Bahar Ara Tatili', '2027-03-08', '2027-03-12'),
    ('Ulusal Egemenlik ve Çocuk Bayramı', '23 Nisan Resmi Tatili', '2027-04-23', '2027-04-23'),
    ('Emek ve Dayanışma Günü', '1 Mayıs Resmi Tatili', '2027-05-01', '2027-05-01'),
    ('Kurban Bayramı Tatili', 'Resmi Bayram Tatili', '2027-05-16', '2027-05-20'),
    ('Atatürk''ü Anma, Gençlik ve Spor Bayramı', '19 Mayıs Resmi Tatili', '2027-05-19', '2027-05-19')
) as v(title, description, start_date, end_date)
where not exists (select 1 from public.holidays);

-- ============================================================================
-- İLK YÖNETİCİ (ADMIN) ATAMA KOMUTU (Onboarding tamamlandıktan sonra çalıştırın):
--   update public.profiles
--   set role = 'admin', status = 'active'
--   where email = 'baskan@ornek.com';
-- ============================================================================
