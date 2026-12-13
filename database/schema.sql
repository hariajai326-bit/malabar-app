-- =====================================================================
-- Malabar Barcode - PostgreSQL schema
-- Works on Netlify DB (Postgres) or any PostgreSQL 14+.
-- Run once in the database SQL editor. Safe to run again (IF NOT EXISTS).
-- =====================================================================

-- USERS: the people who log in (User ID = employee_code)
create table if not exists app_users (
  employee_code   text primary key,                 -- e.g. '5116'
  display_name    text not null,                    -- e.g. 'HARI PRAKASH.S'
  password_salt   text not null,
  password_hash   text not null,                    -- PBKDF2-SHA256 hash, never the plain password
  is_admin        boolean not null default false,   -- true only for '5116'
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint employee_code_format check (employee_code ~ '^[A-Za-z0-9]{2,20}$')
);

-- SESSIONS: login tokens (12 hours)
create table if not exists app_sessions (
  token           uuid primary key,
  employee_code   text not null references app_users(employee_code) on delete cascade,
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null
);
create index if not exists app_sessions_expires_idx on app_sessions (expires_at);

-- PER-USER SETTINGS: font, preview columns, shape, custom preset (one row per key per user)
create table if not exists app_user_settings (
  employee_code   text not null references app_users(employee_code) on delete cascade,
  setting_key     text not null check (setting_key in (
                    'rkr_selected_font', 'rkr_preview_cols', 'rkr_preview_shape_v2', 'rkr_custom_preset', 'rkr_print_history')),
  setting_value   text not null,
  updated_at      timestamptz not null default now(),
  primary key (employee_code, setting_key)
);

-- PRINT HISTORY: every barcode printed
create table if not exists print_history (
  id              bigint generated always as identity primary key,
  employee_code   text not null references app_users(employee_code) on delete cascade,
  code            text,
  dno             text,
  sorb            text,
  tag_id          text,
  category        text,
  gwt             numeric(12,3),
  lwt             numeric(12,3),
  printed_at      timestamptz not null default now(),
  entry           jsonb                              -- the full original entry, so nothing is lost
);
create index if not exists print_history_user_idx on print_history (employee_code, printed_at desc);
create index if not exists print_history_code_idx on print_history (code);

-- BARCODE RECORDS: Manual Entry / Excel / Bulk Paste rows
create table if not exists barcode_records (
  id              bigint generated always as identity primary key,
  employee_code   text not null references app_users(employee_code) on delete cascade,  -- who entered it
  code            text not null,
  dno             text,
  sorb            text,
  tag_id          text,
  category        text,
  gwt             numeric(12,3),
  lwt             numeric(12,3),
  source          text not null default 'manual' check (source in ('manual', 'excel', 'bulk_paste')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (code)
);
create index if not exists barcode_records_category_idx on barcode_records (category);

-- AUDIT LOG: who changed what (password resets, new users)
create table if not exists audit_log (
  id              bigint generated always as identity primary key,
  actor_code      text references app_users(employee_code) on delete set null,
  action          text not null,                    -- 'login', 'password_changed', 'admin_reset', 'user_added'
  target_code     text,
  created_at      timestamptz not null default now()
);

-- Keep updated_at current
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists app_users_updated on app_users;
create trigger app_users_updated before update on app_users
  for each row execute function set_updated_at();

drop trigger if exists app_user_settings_updated on app_user_settings;
create trigger app_user_settings_updated before update on app_user_settings
  for each row execute function set_updated_at();

drop trigger if exists barcode_records_updated on barcode_records;
create trigger barcode_records_updated before update on barcode_records
  for each row execute function set_updated_at();
