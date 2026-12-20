create type public.app_role as enum ('admin', 'client');
create type public.booking_status as enum ('menunggu', 'dikerjakan', 'selesai', 'dibatalkan');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  full_name text not null,
  created_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- user_roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Lihat peran sendiri" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Lihat profil sendiri atau admin" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- signup trigger
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _username text := lower(coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), split_part(new.email, '@', 1)));
begin
  insert into public.profiles (id, username, full_name)
  values (new.id, _username, coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), _username));
  insert into public.user_roles (user_id, role) values (new.id, 'client');
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- services
create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  price integer not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.services to authenticated;
grant all on public.services to service_role;
alter table public.services enable row level security;

create policy "Semua pengguna melihat layanan" on public.services
  for select to authenticated using (true);
create policy "Admin menambah layanan" on public.services
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin mengubah layanan" on public.services
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admin menghapus layanan" on public.services
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid references public.services(id) on delete set null,
  service_name text not null default '',
  price integer not null default 0,
  duration_minutes integer not null default 0,
  motorcycle text not null check (char_length(motorcycle) between 2 and 60),
  plate text not null check (char_length(plate) between 3 and 15),
  booking_date date not null,
  booking_time time not null,
  status public.booking_status not null default 'menunggu',
  created_at timestamptz not null default now()
);
create index bookings_user_created_idx on public.bookings (user_id, created_at desc);
create index bookings_service_id_idx on public.bookings (service_id);
create index bookings_status_idx on public.bookings (status);
grant select, insert, update on public.bookings to authenticated;
grant all on public.bookings to service_role;
alter table public.bookings enable row level security;

create policy "Lihat booking sendiri atau admin" on public.bookings
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Client membuat booking sendiri" on public.bookings
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Ubah booking sendiri atau admin" on public.bookings
  for update to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create or replace function public.bookings_before_insert()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  _svc public.services%rowtype;
begin
  select * into _svc from public.services where id = new.service_id;
  if not found then
    raise exception 'Layanan tidak ditemukan';
  end if;
  new.service_name := _svc.name;
  new.price := _svc.price;
  new.duration_minutes := _svc.duration_minutes;
  new.plate := upper(trim(new.plate));
  new.motorcycle := trim(new.motorcycle);
  if auth.uid() is not null then
    new.status := 'menunggu';
    if new.booking_date < (now() at time zone 'Asia/Jakarta')::date then
      raise exception 'Tanggal booking tidak boleh di masa lalu';
    end if;
    if new.booking_time < time '08:00' or new.booking_time > time '16:00' then
      raise exception 'Jam booking harus antara 08.00 dan 16.00';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.bookings_before_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  -- hanya status yang boleh berubah (service_id boleh menjadi kosong saat layanan dihapus)
  new.id := old.id;
  new.user_id := old.user_id;
  if new.service_id is not null then
    new.service_id := old.service_id;
  end if;
  new.service_name := old.service_name;
  new.price := old.price;
  new.duration_minutes := old.duration_minutes;
  new.motorcycle := old.motorcycle;
  new.plate := old.plate;
  new.booking_date := old.booking_date;
  new.booking_time := old.booking_time;
  new.created_at := old.created_at;
  if new.status is distinct from old.status and not public.has_role(auth.uid(), 'admin') then
    if not (old.status = 'menunggu' and new.status = 'dibatalkan') then
      raise exception 'Hanya booking berstatus Menunggu yang bisa dibatalkan';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.bookings_before_insert() from public, anon, authenticated;
revoke execute on function public.bookings_before_update() from public, anon, authenticated;

create trigger bookings_before_insert_trg before insert on public.bookings
  for each row execute function public.bookings_before_insert();
create trigger bookings_before_update_trg before update on public.bookings
  for each row execute function public.bookings_before_update();

-- statistik (mengikuti hak akses pemanggil)
create or replace function public.booking_stats()
returns table (total bigint, menunggu bigint, dikerjakan bigint, selesai bigint, dibatalkan bigint, pendapatan bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select
    count(*),
    count(*) filter (where status = 'menunggu'),
    count(*) filter (where status = 'dikerjakan'),
    count(*) filter (where status = 'selesai'),
    count(*) filter (where status = 'dibatalkan'),
    coalesce(sum(price) filter (where status = 'selesai'), 0)
  from public.bookings
$$;
revoke execute on function public.booking_stats() from public, anon;
grant execute on function public.booking_stats() to authenticated, service_role;

insert into public.services (id, name, description, price, duration_minutes) values
  ('11111111-0000-0000-0000-000000000001', 'Ganti Oli', 'Penggantian oli mesin dengan oli berkualitas, termasuk pengecekan filter.', 55000, 20),
  ('11111111-0000-0000-0000-000000000002', 'Service Ringan', 'Pembersihan karburator/injeksi, setel rantai, cek busi dan rem.', 85000, 45),
  ('11111111-0000-0000-0000-000000000003', 'Service Besar', 'Servis menyeluruh: mesin, CVT, kelistrikan, dan komponen kaki-kaki.', 250000, 180),
  ('11111111-0000-0000-0000-000000000004', 'Ganti Kampas Rem', 'Penggantian kampas rem depan atau belakang beserta penyetelan.', 60000, 30),
  ('11111111-0000-0000-0000-000000000005', 'Tune Up', 'Penyetelan mesin agar tarikan kembali responsif dan irit bahan bakar.', 120000, 60),
  ('11111111-0000-0000-0000-000000000006', 'Ganti Ban', 'Bongkar pasang ban luar dan dalam, termasuk balancing sederhana.', 185000, 40);
