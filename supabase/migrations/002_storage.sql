-- Storage buckets for team logos and player photographs.
-- Run after 001_init.sql in the Supabase SQL editor.

insert into storage.buckets (id, name, public)
values
  ('team-logos', 'team-logos', true),
  ('player-photos', 'player-photos', true)
on conflict (id) do nothing;

drop policy if exists "Public read team logos" on storage.objects;
create policy "Public read team logos"
  on storage.objects for select
  using (bucket_id = 'team-logos');

drop policy if exists "Public read player photos" on storage.objects;
create policy "Public read player photos"
  on storage.objects for select
  using (bucket_id = 'player-photos');

drop policy if exists "Admins upload team logos" on storage.objects;
create policy "Admins upload team logos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'team-logos' and public.is_admin());

drop policy if exists "Admins update team logos" on storage.objects;
create policy "Admins update team logos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'team-logos' and public.is_admin())
  with check (bucket_id = 'team-logos' and public.is_admin());

drop policy if exists "Admins delete team logos" on storage.objects;
create policy "Admins delete team logos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'team-logos' and public.is_admin());

drop policy if exists "Admins upload player photos" on storage.objects;
create policy "Admins upload player photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'player-photos' and public.is_admin());

drop policy if exists "Admins update player photos" on storage.objects;
create policy "Admins update player photos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'player-photos' and public.is_admin())
  with check (bucket_id = 'player-photos' and public.is_admin());

drop policy if exists "Admins delete player photos" on storage.objects;
create policy "Admins delete player photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'player-photos' and public.is_admin());
