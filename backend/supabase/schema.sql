-- NakhLink database schema for a self-hosted backend (Supabase / PostgreSQL)
-- Run in the Supabase SQL editor. Row-level security keeps each farmer's data private
-- while Market listings stay public.

create extension if not exists "pgcrypto";

-- ---------- people & farms ----------
create table profiles (
  id          uuid primary key references auth.users on delete cascade,
  name        text check (char_length(name) <= 60),
  farm_name   text check (char_length(farm_name) <= 60),
  area        text,                       -- Liwa, Madinat Zayed, Ghayathi …
  language    text default 'ar' check (language in ('ar', 'en')),
  created_at  timestamptz default now()
);

create table farms (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null references profiles on delete cascade,
  name        text not null,
  area        text,
  blocks      text[] default '{A,B,C,D,E,F}',
  created_at  timestamptz default now()
);

-- ---------- devices, telemetry, alerts ----------
create table devices (
  id          text primary key,           -- AQ-01, TR-02, GD-05 …
  farm_id     uuid not null references farms on delete cascade,
  type        text not null check (type in ('aqua', 'terra', 'guard')),
  name        text,
  block       text,
  firmware    text,
  battery     int,
  rssi        int,
  last_seen   timestamptz
);

create table telemetry (
  id          bigint generated always as identity primary key,
  device_id   text not null references devices on delete cascade,
  ts          timestamptz not null,
  readings    jsonb not null,             -- { "tds": 1890, "ph": 7.6, … }
  lines       jsonb                       -- AQ-02 only: { "A": 18.2, … }
);
create index telemetry_device_ts on telemetry (device_id, ts desc);

create table alerts (
  id          uuid primary key default gen_random_uuid(),
  farm_id     uuid not null references farms on delete cascade,
  device_id   text references devices,
  rule        text not null,              -- tds, activity, leak, uneven, offline …
  severity    text not null check (severity in ('info', 'warning', 'critical')),
  status      text not null default 'active' check (status in ('active', 'acknowledged', 'resolved')),
  block       text,
  palm        text,
  title       jsonb not null,             -- { "k": "Possible leak on line {b}", "v": { "b": "C" } }
  message     jsonb not null,
  actions     jsonb not null default '[]',
  created_at  timestamptz default now(),
  resolved_at timestamptz,
  resolution  text
);

-- ---------- market ----------
create table listings (
  id          uuid primary key default gen_random_uuid(),
  seller      uuid not null references profiles on delete cascade,
  variety     text not null check (variety in ('Khalas', 'Lulu', 'Fard', 'Khenaizi', 'Barhi', 'Dabbas')),
  grade       text not null,
  stage       text not null check (stage in ('Khalal', 'Rutab', 'Tamr')),
  qty_kg      numeric not null check (qty_kg > 0),
  price_aed   numeric not null check (price_aed > 0),
  description text check (char_length(description) <= 300),
  photo_path  text,                       -- storage bucket path
  active      boolean default true,
  created_at  timestamptz default now()
);

create table order_requests (
  id          uuid primary key default gen_random_uuid(),
  listing_id  uuid not null references listings on delete cascade,
  buyer       uuid not null references profiles on delete cascade,
  qty_kg      numeric not null check (qty_kg > 0),
  status      text not null default 'New' check (status in ('New', 'Confirmed', 'Delivered', 'Cancelled')),
  created_at  timestamptz default now()
);

-- ---------- Vision training dataset ----------
create table dataset_items (
  id          uuid primary key default gen_random_uuid(),
  contributor uuid not null references profiles on delete cascade,
  mode        text not null check (mode in ('health', 'variety')),
  label       text not null,
  ai_guess    text,
  notes       text,
  photo_path  text not null,
  verified_by text,                       -- expert who confirmed the label
  created_at  timestamptz default now()
);

create table course_progress (
  user_id     uuid references profiles on delete cascade,
  course_id   text,
  lessons     text[] default '{}',
  primary key (user_id, course_id)
);

create table push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles on delete cascade,
  subscription jsonb not null,
  created_at  timestamptz default now()
);

-- ---------- row-level security ----------
alter table profiles enable row level security;
alter table farms enable row level security;
alter table devices enable row level security;
alter table telemetry enable row level security;
alter table alerts enable row level security;
alter table listings enable row level security;
alter table order_requests enable row level security;
alter table dataset_items enable row level security;
alter table course_progress enable row level security;
alter table push_subscriptions enable row level security;

create policy "own profile"        on profiles        for all using (id = auth.uid()) with check (id = auth.uid());
create policy "own farms"          on farms           for all using (owner = auth.uid()) with check (owner = auth.uid());
create policy "own devices"        on devices         for all using (farm_id in (select id from farms where owner = auth.uid()));
create policy "own telemetry"      on telemetry       for select using (device_id in (select d.id from devices d join farms f on f.id = d.farm_id where f.owner = auth.uid()));
create policy "own alerts"         on alerts          for all using (farm_id in (select id from farms where owner = auth.uid()));
create policy "listings readable"  on listings        for select using (active);
create policy "sellers manage own" on listings        for all using (seller = auth.uid()) with check (seller = auth.uid());
create policy "buyer sees own"     on order_requests  for select using (buyer = auth.uid() or listing_id in (select id from listings where seller = auth.uid()));
create policy "buyer creates"      on order_requests  for insert with check (buyer = auth.uid());
create policy "seller updates"     on order_requests  for update using (listing_id in (select id from listings where seller = auth.uid()));
create policy "dataset readable"   on dataset_items   for select using (auth.role() = 'authenticated');
create policy "dataset own"        on dataset_items   for insert with check (contributor = auth.uid());
create policy "own progress"       on course_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own push"           on push_subscriptions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Telemetry is written by devices through a server-side function using the service role key.
