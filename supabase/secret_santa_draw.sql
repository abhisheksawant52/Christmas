-- Run once in the Supabase SQL Editor to enable private Secret Santa draw links.
create table if not exists public.christmas_secret_santa_draw (
  giver_registration_id bigint primary key references public.christmas_registrations(id) on delete cascade,
  token text not null unique check (char_length(token) = 64),
  recipient_name text not null,
  recipient_wing text not null,
  recipient_flat_number text not null,
  shared_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.christmas_secret_santa_draw
  add column if not exists shared_at timestamptz;
alter table public.christmas_secret_santa_draw enable row level security;
notify pgrst, 'reload schema';
