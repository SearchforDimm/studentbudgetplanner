-- Fitur dari desain desktop: tabungan, daftar "Nanti dulu", profil lengkap, pengingat, masukan, hapus akun.

alter table profiles
  add column campus text not null default '' check (char_length(campus) <= 80),
  add column study text not null default '' check (char_length(study) <= 80),
  add column residence text check (residence in ('kos', 'ortu')),
  add column avatar text check (avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$' and char_length(avatar) <= 40000);

-- Pengingat muncul di Beranda saat app dibuka.
alter table alert_settings
  add column remind_daily boolean not null default true,
  add column remind_agenda boolean not null default true,
  add column weekly_summary boolean not null default false;

create table savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('emergency', 'goal')),
  name text not null check (char_length(name) between 1 and 80),
  target_amount bigint not null check (target_amount > 0),
  target_date date,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create unique index on savings_goals (user_id) where kind = 'emergency' and not archived;

-- Isi tabungan = jumlah amount. from_balance = false untuk uang yang sudah terkumpul sebelum dicatat di app.
create table savings_moves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  goal_id uuid not null,
  amount bigint not null check (amount <> 0),
  from_balance boolean not null default true,
  created_at timestamptz not null default now(),
  foreign key (goal_id, user_id) references savings_goals (id, user_id) on delete cascade
);
create index on savings_moves (user_id, goal_id);

create table wishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  amount bigint not null check (amount > 0),
  category text not null references categories,
  remind_on date,
  created_at timestamptz not null default now()
);
create index on wishes (user_id);

create table feedback (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('saran', 'masalah', 'lainnya')),
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['savings_goals', 'savings_moves', 'wishes', 'feedback'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy owner on %I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

-- Pengguna hanya bisa menghapus akunnya sendiri; semua data ikut terhapus lewat cascade.
create function delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid())
$$;
revoke execute on function delete_account() from public, anon;
grant execute on function delete_account() to authenticated;
