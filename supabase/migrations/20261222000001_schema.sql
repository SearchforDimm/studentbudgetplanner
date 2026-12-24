-- Semua nominal bigint rupiah. Semua tanggal kalender dalam zona Asia/Jakarta.

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  busy_days smallint[] not null default '{1,2,3,4}',  -- hari kuliah penuh, 0 = Minggu
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create table accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('total', 'cash', 'bank', 'ewallet')),
  opening_balance bigint not null,
  unique (user_id, kind)
);

create table income_sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('parents', 'scholarship', 'parttime')),
  amount bigint not null check (amount > 0),
  next_date date not null,
  recurring boolean not null,
  recurrence_day smallint not null check (recurrence_day between 1 and 31),
  unique (user_id, kind)
);

-- Kategori tetap untuk MVP (kategori kustom ada di backlog).
create table categories (
  slug text primary key,
  name text not null,
  kind text not null check (kind in ('need', 'want')),
  sort smallint not null
);

insert into categories (slug, name, kind, sort) values
  ('makan', 'Makan & minum', 'need', 1),
  ('jajan', 'Jajan & ngopi', 'want', 2),
  ('pribadi', 'Kebutuhan pribadi', 'need', 3),
  ('transport', 'Transport', 'need', 4),
  ('fotokopi', 'Fotokopi & cetak', 'need', 5),
  ('laundry', 'Laundry', 'need', 6),
  ('iuran', 'Iuran organisasi', 'need', 7),
  ('lainnya', 'Lainnya', 'need', 8);

create table academic_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  tag text not null check (tag in ('academic', 'organization')),
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  unique (id, user_id)
);

create table obligations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  academic_event_id uuid,
  name text not null check (char_length(name) between 1 and 80),
  category text not null references categories,
  amount bigint not null check (amount > 0),
  due_date date not null,              -- jatuh tempo berikutnya yang belum dibayar
  recurrence text not null check (recurrence in ('once', 'weekly', 'monthly')),
  recurrence_day smallint not null check (recurrence_day between 1 and 31), -- tanggal asli, supaya 31 Jan tidak bergeser ke 28
  source text not null check (source in ('routine', 'academic', 'organization', 'planned')),
  done boolean not null default false, -- hanya untuk recurrence = once
  unique (id, user_id),
  foreign key (academic_event_id, user_id) references academic_events (id, user_id) on delete cascade
);
create index on obligations (user_id, due_date);

create table periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  budget_total bigint not null check (budget_total >= 0),
  split_preset text not null default 'seimbang' check (split_preset in ('hemat', 'seimbang', 'fleksibel')),
  daily_limit_override bigint check (daily_limit_override > 0),
  adaptive_ratio double precision check (adaptive_ratio > 1),
  unique (user_id, start_date),
  unique (id, user_id)
);

create table category_budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  period_id uuid not null,
  category text not null references categories,
  limit_amount bigint not null check (limit_amount >= 0),
  unique (period_id, category),
  unique (id, user_id),
  foreign key (period_id, user_id) references periods (id, user_id) on delete cascade
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null check (type in ('expense', 'income')),
  amount bigint not null check (amount > 0),
  category text references categories,
  occurred_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 120),
  obligation_id uuid,                  -- terisi kalau ini pembayaran kebutuhan wajib
  obligation_due date,                 -- jatuh tempo yang dibayar, dipakai saat dibatalkan
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  check ((type = 'expense') = (category is not null)),
  foreign key (obligation_id, user_id) references obligations (id, user_id) on delete set null (obligation_id)
);
create index on transactions (user_id, occurred_at desc) where deleted_at is null;

create table alert_settings (
  user_id uuid primary key references auth.users on delete cascade,
  warn_80 boolean not null default true,
  warn_100 boolean not null default true
);

create table alert_events (
  user_id uuid not null references auth.users on delete cascade,
  category_budget_id uuid not null,
  threshold smallint not null check (threshold in (80, 100)),
  shown_at timestamptz not null default now(),
  primary key (category_budget_id, threshold),
  foreign key (category_budget_id, user_id) references category_budgets (id, user_id) on delete cascade
);

-- Metrik produk PRD §4. Tidak pernah berisi nominal.
create table app_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  seconds integer,
  created_at timestamptz not null default now()
);
