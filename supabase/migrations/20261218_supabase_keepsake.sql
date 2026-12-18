create or replace function public.is_project_firebase_user()
returns boolean
language sql
stable
as $$
  select
    auth.jwt() ->> 'iss' = 'https://securetoken.google.com/mimetic-epoch-d67s8'
    and auth.jwt() ->> 'aud' = 'mimetic-epoch-d67s8'
    and auth.jwt() ->> 'email_verified' = 'true'
$$;

create or replace function public.is_keepsake_creator()
returns boolean
language sql
stable
as $$
  select
    public.is_project_firebase_user()
    and lower(coalesce(auth.jwt() ->> 'email', '')) in (
      'parwaryaniket@gmail.com',
      'bansalc230@gmail.com'
    )
$$;

create table if not exists public.keepsakes (
  id text primary key check (id = 'shared'),
  owner_uid text not null,
  is_published boolean not null default false,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.keepsakes enable row level security;
revoke all on public.keepsakes from anon, authenticated;
grant select, insert, update on public.keepsakes to anon, authenticated;

drop policy if exists "Verified visitors read published keepsake" on public.keepsakes;
create policy "Verified visitors read published keepsake"
  on public.keepsakes
  for select
  to anon, authenticated
  using (
    public.is_project_firebase_user()
    and (is_published or public.is_keepsake_creator())
  );

drop policy if exists "Creators create keepsake" on public.keepsakes;
create policy "Creators create keepsake"
  on public.keepsakes
  for insert
  to anon, authenticated
  with check (
    public.is_keepsake_creator()
    and owner_uid = (auth.jwt() ->> 'sub')
  );

drop policy if exists "Creators update keepsake" on public.keepsakes;
create policy "Creators update keepsake"
  on public.keepsakes
  for update
  to anon, authenticated
  using (public.is_keepsake_creator())
  with check (
    public.is_keepsake_creator()
    and owner_uid = (auth.jwt() ->> 'sub')
  );

create table if not exists public.keepsake_visitors (
  visitor_uid text primary key,
  display_name text not null,
  email text not null,
  visit_count integer not null check (visit_count between 1 and 10000),
  first_seen_at timestamptz not null,
  last_seen_at timestamptz not null
);

alter table public.keepsake_visitors enable row level security;
revoke all on public.keepsake_visitors from anon, authenticated;
grant select, insert, update, delete on public.keepsake_visitors to anon, authenticated;

drop policy if exists "Creators manage visitor logs" on public.keepsake_visitors;
create policy "Creators manage visitor logs"
  on public.keepsake_visitors
  for all
  to anon, authenticated
  using (public.is_keepsake_creator())
  with check (public.is_keepsake_creator());

drop policy if exists "Visitors manage their own check-in" on public.keepsake_visitors;
create policy "Visitors manage their own check-in"
  on public.keepsake_visitors
  for all
  to anon, authenticated
  using (
    public.is_project_firebase_user()
    and visitor_uid = auth.jwt() ->> 'sub'
    and lower(email) = lower(auth.jwt() ->> 'email')
  )
  with check (
    public.is_project_firebase_user()
    and visitor_uid = auth.jwt() ->> 'sub'
    and lower(email) = lower(auth.jwt() ->> 'email')
  );

insert into storage.buckets (id, name, public, file_size_limit)
values ('keepsake-media', 'keepsake-media', false, 72000000)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit;

drop policy if exists "Verified visitors read keepsake media" on storage.objects;
create policy "Verified visitors read keepsake media"
  on storage.objects
  for select
  to anon, authenticated
  using (
    bucket_id = 'keepsake-media'
    and public.is_project_firebase_user()
  );

drop policy if exists "Creators upload keepsake media" on storage.objects;
create policy "Creators upload keepsake media"
  on storage.objects
  for insert
  to anon, authenticated
  with check (
    bucket_id = 'keepsake-media'
    and public.is_keepsake_creator()
    and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
  );

drop policy if exists "Creators delete their keepsake media" on storage.objects;
create policy "Creators delete their keepsake media"
  on storage.objects
  for delete
  to anon, authenticated
  using (
    bucket_id = 'keepsake-media'
    and public.is_keepsake_creator()
    and (storage.foldername(name))[1] = auth.jwt() ->> 'sub'
  );
