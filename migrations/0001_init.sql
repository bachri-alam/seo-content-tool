-- Accounts, sessions, per user settings and jobs.
--
-- Every identifier is generated in Node rather than by the database, so this
-- file needs no extensions and runs unchanged on managed Postgres and on the
-- embedded build used for local development.

create table if not exists users (
  id            text primary key,
  name          text not null,
  email         text not null,
  phone         text not null,
  password_hash text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Email is stored already trimmed and lowercased by the application.
create unique index if not exists users_email_key on users (email);

create table if not exists sessions (
  id           text primary key,
  user_id      text not null references users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null,
  user_agent   text
);

create index if not exists sessions_user_idx on sessions (user_id);
create index if not exists sessions_expires_idx on sessions (expires_at);

create table if not exists user_settings (
  user_id    text primary key references users (id) on delete cascade,
  config     text not null default '{}',
  secrets    text,
  updated_at timestamptz not null default now()
);

create table if not exists jobs (
  id                 text primary key,
  user_id            text not null references users (id) on delete cascade,
  created_at         timestamptz not null,
  updated_at         timestamptz not null,
  status             text not null,
  keyword            text not null,
  -- Codes and labels are both kept. The label is the neutral English text that
  -- was sent to the models when the job ran; the code is what the interface
  -- resolves against the active language.
  country            text not null,
  content_type       text not null,
  language           text not null,
  country_label      text not null,
  content_type_label text not null,
  language_label     text not null,
  depth              text,
  score              double precision,
  -- The whole job document as JSON text rather than jsonb. Scraped competitor
  -- pages can contain a NUL character, which JSON.stringify turns into a six
  -- character unicode escape, and Postgres rejects that escape inside jsonb.
  -- A text column accepts it, and nothing here queries inside the document.
  doc                text not null,
  claimed_by         text,
  heartbeat_at       timestamptz,
  version            bigint not null default 1
);

create index if not exists jobs_owner_idx on jobs (user_id, created_at desc);
create index if not exists jobs_claim_idx on jobs (heartbeat_at);
