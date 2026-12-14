// Single source of truth for the database schema.
// `npm run db:schema` writes the same SQL to db/schema.sql so it can be pasted into the Supabase SQL editor.
// The app also applies it automatically (idempotent) on first connection.
export const SCHEMA_SQL = `
create table if not exists partners (
  id             serial primary key,
  slug           text not null unique,
  name           text not null,
  contact_person text,
  contact_email  text,
  contact_phone  text,
  logo_mime      text,
  logo_data      text,                 -- base64 (<= 300 KB, validated in the API)
  status         text not null default 'active' check (status in ('active','inactive')),
  is_sample      boolean not null default false,
  created_at     timestamptz not null default now()
);
create unique index if not exists partners_name_uq on partners (lower(name));

create table if not exists registrations (
  id                serial primary key,
  partner_id        integer not null references partners(id) on delete cascade,
  participant_name  text not null,
  participant_email text not null,
  participant_phone text,
  status            text not null default 'pending' check (status in ('pending','verified','rejected')),
  registered_at     timestamptz not null default now(),
  verified_at       timestamptz,
  verified_by       text,
  notes             text,
  deleted_at        timestamptz,
  deleted_by        text,
  delete_reason     text,
  is_sample         boolean not null default false,
  created_at        timestamptz not null default now()
);
create index if not exists registrations_partner_idx on registrations (partner_id, status);
-- Duplicate protection: one live (non-rejected, non-deleted) registration per participant e-mail / phone, across ALL partners.
create unique index if not exists registrations_email_uq
  on registrations (lower(participant_email)) where deleted_at is null and status <> 'rejected';
create unique index if not exists registrations_phone_uq
  on registrations ((regexp_replace(participant_phone, '[^0-9]', '', 'g')))
  where deleted_at is null and status <> 'rejected' and participant_phone is not null and participant_phone <> '';

create table if not exists points_ledger (
  id              serial primary key,
  partner_id      integer not null references partners(id) on delete cascade,
  points          integer not null,
  kind            text not null check (kind in ('registration','milestone','campaign','bonus','adjustment')),
  reason          text not null,
  registration_id integer references registrations(id) on delete set null,
  milestone_key   text,
  earned_at       timestamptz not null default now(),
  created_by      text,
  voided_at       timestamptz,
  void_reason     text,
  is_sample       boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists ledger_partner_idx on points_ledger (partner_id, earned_at);
-- A verified registration can only ever be scored once; a milestone can only be active once per partner.
create unique index if not exists ledger_registration_uq
  on points_ledger (registration_id) where kind = 'registration' and voided_at is null;
create unique index if not exists ledger_milestone_uq
  on points_ledger (partner_id, milestone_key) where kind = 'milestone' and voided_at is null;

create table if not exists settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists announcements (
  id            serial primary key,
  kind          text not null check (kind in ('daily','weekly')),
  period_key    text not null,
  message       text not null,
  status        text not null default 'draft' check (status in ('draft','approved','published','skipped')),
  generated_at  timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  approved_by   text,
  approved_at   timestamptz,
  published_by  text,
  published_at  timestamptz,
  delivery      text,
  delivery_note text,
  unique (kind, period_key)
);

create table if not exists audit_log (
  id         serial primary key,
  actor      text not null,
  action     text not null,
  entity     text,
  entity_id  text,
  details    jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_created_idx on audit_log (created_at desc);

create table if not exists admin_users (
  id            serial primary key,
  email         text not null unique,
  name          text,
  password_hash text not null,
  created_at    timestamptz not null default now()
);
`;
