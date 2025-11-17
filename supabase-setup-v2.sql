-- GPT Hesap Yönetim Sistemi
-- Tam Supabase Kurulum Script'i (v2)
-- Bu dosyayı Supabase SQL Editor'da tek seferde çalıştırabilirsiniz.

------------------------------------------------------------
-- 1. Gerekli eklentiler
------------------------------------------------------------

create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";
create extension if not exists pg_net;
create extension if not exists pg_cron;

------------------------------------------------------------
-- 1.1 Sistem ayarları tablosu (otomatik secret üretimi)
------------------------------------------------------------

create table if not exists public.system_settings (
  key text primary key,
  value text not null
);

-- ALERT_EMAIL_FROM sabit varsayılan (UI'den değişmeyecek)
insert into public.system_settings (key, value)
values ('ALERT_EMAIL_FROM', 'onboarding@resend.dev')
on conflict (key) do nothing;

-- WEBHOOK_SECRET otomatik üret (yoksa)
insert into public.system_settings (key, value)
values ('WEBHOOK_SECRET', encode(gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

-- ENCRYPTION_KEY otomatik üret (yoksa) – 32 byte (AES‑256 için uygun)
insert into public.system_settings (key, value)
values ('ENCRYPTION_KEY', encode(gen_random_bytes(32), 'hex'))
on conflict (key) do nothing;

-- NODE_ENV için bilgilendirici kayıt (uygulama ortamdan okur, DB sadece referans)
insert into public.system_settings (key, value)
values ('NODE_ENV_DEFAULT', 'production')
on conflict (key) do nothing;

------------------------------------------------------------
-- 2. Temel tablolar
------------------------------------------------------------

-- 2.1 Users tablosu (auth.users ile senkron)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  password_hash text not null default '',
  full_name text,
  role text not null default 'user' check (role in ('user', 'admin')),
  two_factor_secret text,
  two_factor_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.2 GPT hesapları
create table if not exists public.gpt_accounts (
  account_id uuid primary key default gen_random_uuid(),
  platform text not null,
  game_name text not null default 'General',
  email text not null,
  password text not null,                -- AES-256 ile şifrelenmiş
  website text,
  authenticator_code text,              -- Şifrelenmiş 2FA secret
  notes text,
  status text not null default 'active' check (status in ('active', 'inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.3 Referral kodları
create table if not exists public.referral_codes (
  code_id uuid primary key default gen_random_uuid(),
  code varchar(8) not null unique,
  platform text not null default 'ChatGPT' check (platform in ('ChatGPT','Gemini','Claude')),
  game text not null, -- Hesap adı
  max_uses integer not null check (max_uses > 0),
  current_uses integer not null default 0 check (current_uses >= 0),
  expiry_date date,
  status text not null default 'active' check (status in ('active', 'used', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.4 Kod atamaları
create table if not exists public.code_assignments (
  assignment_id uuid primary key default gen_random_uuid(),
  code_id uuid not null references public.referral_codes(code_id) on delete cascade,
  account_id uuid not null references public.gpt_accounts(account_id) on delete cascade,
  qr_code_used boolean not null default false,
  secret_key_revealed boolean not null default false,
  secret_key_revealed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2.5 Günlük limit (şu an API'de devre dışı ama ilerisi için hazır)
create table if not exists public.daily_code_limit (
  limit_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  account_id uuid not null references public.gpt_accounts(account_id) on delete cascade,
  claimed_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, account_id, claimed_date)
);

------------------------------------------------------------
-- 3. Yardımcı fonksiyonlar ve updated_at trigger'ları
------------------------------------------------------------

-- updated_at alanını otomatik güncelleyen fonksiyon
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Users
drop trigger if exists set_users_updated_at on public.users;
create trigger set_users_updated_at
before update on public.users
for each row
execute function public.set_updated_at();

-- GPT Accounts
drop trigger if exists set_gpt_accounts_updated_at on public.gpt_accounts;
create trigger set_gpt_accounts_updated_at
before update on public.gpt_accounts
for each row
execute function public.set_updated_at();

-- Referral Codes
drop trigger if exists set_referral_codes_updated_at on public.referral_codes;
create trigger set_referral_codes_updated_at
before update on public.referral_codes
for each row
execute function public.set_updated_at();

-- Code Assignments
drop trigger if exists set_code_assignments_updated_at on public.code_assignments;
create trigger set_code_assignments_updated_at
before update on public.code_assignments
for each row
execute function public.set_updated_at();

------------------------------------------------------------
-- 4. auth.users -> public.users senkronizasyonu
------------------------------------------------------------

create or replace function public.sync_user_from_auth()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.sync_user_from_auth();

------------------------------------------------------------
-- 5. 2FA devre dışı uyarı sistemi (Edge Function entegrasyonu)
------------------------------------------------------------

-- Edge Function URL (send-2fa-disabled-email)
create or replace function public._edge_2fa_alert_url()
returns text
language sql
as $$
  select 'https://kvivfwumlnipnfegzgsn.supabase.co/functions/v1/send-2fa-disabled-email';
$$;

-- Webhook secret'ini saklayan fonksiyon
create or replace function public._edge_2fa_alert_secret()
returns text
language sql
as $$
  select value
  from public.system_settings
  where key = 'WEBHOOK_SECRET';
$$;

-- authenticator_code NULL olunca mail tetikleyen trigger fonksiyonu
create or replace function public.notify_2fa_disabled()
returns trigger
language plpgsql
as $$
declare
  _url text;
  _secret text;
  _body jsonb;
begin
  if tg_op = 'UPDATE' then
    if coalesce(old.authenticator_code, '') <> '' and coalesce(new.authenticator_code, '') = '' then
      _url := public._edge_2fa_alert_url();
      _secret := public._edge_2fa_alert_secret();

      _body := jsonb_build_object(
        'gpt_account_id', new.account_id,
        'account_id', new.account_id,
        'email', new.email,
        'platform', new.platform,
        'game_name', new.game_name
      );

      perform net.http_post(
        url := _url,
        headers := jsonb_build_object(
          'Content-Type','application/json',
          'x-webhook-secret', _secret
        ),
        body := _body
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_2fa_disabled on public.gpt_accounts;
create trigger trg_notify_2fa_disabled
after update on public.gpt_accounts
for each row
execute function public.notify_2fa_disabled();

------------------------------------------------------------
-- 6. Otomatik 2FA kontrolü için cron job (Edge Function: check-2fa-status)
------------------------------------------------------------

-- Not: Bu job, check-2fa-status Edge Function'ını periyodik olarak çağırır.
-- Edge Function URL'ini kendi projenize göre güncelleyin.

do $$
begin
  -- Aynı isimde job varsa sil
  perform cron.unschedule('check-2fa-status-job');
exception
  when undefined_function then
    null;
end;
$$;

select cron.schedule(
  'check-2fa-status-job',
  '*/5 * * * *', -- her 5 dakikada bir
  $$
  select net.http_post(
    url := 'https://kvivfwumlnipnfegzgsn.supabase.co/functions/v1/check-2fa-status',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := '{}'::jsonb
  );
  $$
);

------------------------------------------------------------
-- 7. Faydalı index'ler
------------------------------------------------------------

create index if not exists idx_gpt_accounts_status on public.gpt_accounts(status);
create index if not exists idx_gpt_accounts_platform on public.gpt_accounts(platform);
create index if not exists idx_referral_codes_code on public.referral_codes(code);
create index if not exists idx_code_assignments_code_id on public.code_assignments(code_id);
create index if not exists idx_code_assignments_account_id on public.code_assignments(account_id);

------------------------------------------------------------
-- 8. Edge Functions ve environment değişkenleri hakkında notlar
------------------------------------------------------------
-- Bu SQL script'i veritabanı tarafını kurar. Aşağıdaki değerler uygulama
-- ve Edge Functions ortamında environment değişkeni olarak ayarlanmalıdır:
--
--  Next.js (Vercel / local .env):
--    NEXT_PUBLIC_SUPABASE_URL
--    NEXT_PUBLIC_SUPABASE_ANON_KEY
--    ENCRYPTION_KEY        -- İsterseniz şu sorgu ile üretilen değer kullanılabilir:
--           select value from public.system_settings where key = 'ENCRYPTION_KEY';
--
--  Supabase Edge Functions (Dashboard → Edge Functions → Secrets):
--    RESEND_API_KEY        -- Resend panelinden alınır
--    ALERT_EMAIL_TO        -- Uyarı mailini alacak adres (örn. velour433@gmail.com)
--    ALERT_EMAIL_FROM      -- Varsayılan: onboarding@resend.dev olarak kullanmanız önerilir
--    WEBHOOK_SECRET        -- Şu sorgudan çıkan değeri kullanın:
--           select public._edge_2fa_alert_secret();
--
--  Örnek CLI komutları:
--    supabase secrets set \\
--      RESEND_API_KEY="<RESEND_API_KEY>" \\
--      ALERT_EMAIL_TO="<your@email>" \\
--      ALERT_EMAIL_FROM="onboarding@resend.dev" \\
--      WEBHOOK_SECRET="$(supabase db query \"select public._edge_2fa_alert_secret();\" --project-ref <PROJECT_REF> --json | jq -r '.[0]._edge_2fa_alert_secret')"
--
--  Edge Functions deploy:
--    supabase functions deploy send-2fa-disabled-email
--    supabase functions deploy check-2fa-status
