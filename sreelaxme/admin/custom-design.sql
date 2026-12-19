-- Sree Laxme: custom design requests (customers upload a design photo and ask for a quote)
create table if not exists public.sl_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text check (char_length(name) <= 80),
  phone text not null check (phone ~ '^\+?[0-9]{10,15}$'),
  kind text check (char_length(kind) <= 40),
  metal text check (char_length(metal) <= 40),
  budget text check (char_length(budget) <= 60),
  note text check (char_length(note) <= 1000),
  images text[] not null default '{}' check (coalesce(array_length(images, 1), 0) <= 3),
  status text not null default 'new' check (status in ('new', 'replied', 'done'))
);
alter table public.sl_requests enable row level security;
grant insert on public.sl_requests to anon, authenticated;
grant select, update, delete on public.sl_requests to authenticated;
drop policy if exists "public send request" on public.sl_requests;
create policy "public send request" on public.sl_requests for insert to anon, authenticated with check (status = 'new');
drop policy if exists "admin read requests" on public.sl_requests;
create policy "admin read requests" on public.sl_requests for select to authenticated using (public.sl_is_admin());
drop policy if exists "admin edit requests" on public.sl_requests;
create policy "admin edit requests" on public.sl_requests for update to authenticated using (public.sl_is_admin()) with check (public.sl_is_admin());
drop policy if exists "admin delete requests" on public.sl_requests;
create policy "admin delete requests" on public.sl_requests for delete to authenticated using (public.sl_is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sl-requests', 'sl-requests', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists "public upload request photos" on storage.objects;
create policy "public upload request photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'sl-requests' and name like 'req/%');
drop policy if exists "admin delete request photos" on storage.objects;
create policy "admin delete request photos" on storage.objects for delete to authenticated
  using (bucket_id = 'sl-requests' and public.sl_is_admin());
