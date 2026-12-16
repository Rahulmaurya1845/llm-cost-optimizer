-- Run once in Supabase: SQL Editor -> New query -> paste -> Run.
create table if not exists reports (
  id text primary key,
  payload jsonb not null,          -- public data only: models, volumes, savings. Never email or company.
  ip_hash text,                    -- salted hash, used only for rate limiting
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  company text,
  role text,
  spend_band text,
  kind text not null check (kind in ('report','call','price_alert')),
  report_id text references reports(id) on delete set null,
  ip_hash text,
  created_at timestamptz not null default now()
);

create table if not exists usage_daily (
  day date primary key,
  llm_calls int not null default 0
);

-- Atomic, persistent daily counter for the LLM hard cap.
create or replace function increment_llm_calls(d date) returns int
language sql as $$
  insert into usage_daily(day, llm_calls) values (d, 1)
  on conflict (day) do update set llm_calls = usage_daily.llm_calls + 1
  returning llm_calls;
$$;

-- Row Level Security on, with NO policies: the public anon key can read nothing.
-- Only our server (service role key) can read or write.
alter table reports enable row level security;
alter table leads enable row level security;
alter table usage_daily enable row level security;

create index if not exists reports_ip_idx on reports(ip_hash, created_at);
create index if not exists leads_ip_idx on leads(ip_hash, created_at);
