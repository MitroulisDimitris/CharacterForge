-- The easter eggs' song (user, 2026-12-25): one file for everyone who is logged in; only the admin adds, changes or removes it.
-- Private: no public link. Safe to run twice.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('egg-song', 'egg-song', false, 20971520, array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "egg song read" on storage.objects;
drop policy if exists "egg song admin adds" on storage.objects;
drop policy if exists "egg song admin changes" on storage.objects;
drop policy if exists "egg song admin removes" on storage.objects;
create policy "egg song read" on storage.objects for select to authenticated
  using (bucket_id = 'egg-song');
create policy "egg song admin adds" on storage.objects for insert to authenticated
  with check (bucket_id = 'egg-song' and public.is_admin());
create policy "egg song admin changes" on storage.objects for update to authenticated
  using (bucket_id = 'egg-song' and public.is_admin())
  with check (bucket_id = 'egg-song' and public.is_admin());
create policy "egg song admin removes" on storage.objects for delete to authenticated
  using (bucket_id = 'egg-song' and public.is_admin());
