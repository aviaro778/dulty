-- Private bucket. Files live at <user id>/<generation id>/<n>.<ext>; edge functions write, users read their own.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('generations', 'generations', false, 15728640, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "own generated images: read" on storage.objects for select to authenticated
  using (bucket_id = 'generations' and (storage.foldername(name))[1] = (select auth.uid())::text);
