create extension if not exists vector;

create table if not exists users (
  id serial primary key,
  email text unique not null,
  password_hash text not null,
  role text not null check (role in ('student', 'admin'))
);

create table if not exists chunks (
  id serial primary key,
  source text not null,
  title text not null,
  heading text not null,
  content text not null,
  allowed_roles text[] not null check (cardinality(allowed_roles) > 0),
  embed_model text not null,
  embedding vector(768) not null
);

create table if not exists audit_log (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  user_email text not null,
  role text not null,
  question text not null,
  answer text not null,
  outcome text not null check (outcome in ('answered', 'not_found', 'blocked', 'error')),
  sources text[] not null default '{}'
);
create index if not exists audit_log_user_time on audit_log (user_email, created_at desc);

-- Recent wrong logins. "client" is a keyed hash of the IP address, not the address.
create table if not exists login_attempts (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  email text not null,
  client text not null
);
create index if not exists login_attempts_lookup on login_attempts (email, client, created_at);

-- Supabase exposes the public schema through its own web API. Row level
-- security with no policies closes that door. The app connects as the table
-- owner, so it is not affected.
alter table users enable row level security;
alter table chunks enable row level security;
alter table audit_log enable row level security;
alter table login_attempts enable row level security;
