-- SUNU MEUBLE — publications des menuisiers + photos
-- À coller dans Supabase : SQL Editor → New query → Run.

-- 1. Table des publications
create table if not exists public.publications (
  id           text primary key,
  artisan_id   text not null,
  title        text not null,
  category     text not null check (category in ('Lits','Armoires','Tables','Salons','Cuisines','Portes')),
  availability text not null check (availability in ('disponible','sur-commande')),
  price_fcfa   integer check (price_fcfa is null or price_fcfa > 0), -- null = « Prix sur devis »
  images       text[] not null default '{}',
  visible      boolean not null default true,
  created_at   timestamptz not null default now()
);

alter table public.publications enable row level security;

-- Lecture : tout le monde (le site filtre les publications masquées côté clients).
drop policy if exists "publications_select" on public.publications;
create policy "publications_select" on public.publications
  for select to anon, authenticated using (true);

-- Écriture : PROVISOIRE. La connexion menuisier est encore simulée dans le site,
-- donc n'importe qui ayant la clé publique peut modifier. À restreindre quand
-- les comptes menuisiers passeront sur Supabase Auth.
drop policy if exists "publications_write_temp" on public.publications;
create policy "publications_write_temp" on public.publications
  for all to anon, authenticated using (true) with check (true);

-- 2. Espace de stockage des photos (public en lecture, 5 Mo max, images seulement)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('publications', 'publications', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "publications_photos_read" on storage.objects;
create policy "publications_photos_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'publications');

-- PROVISOIRE, même raison que plus haut.
drop policy if exists "publications_photos_write_temp" on storage.objects;
create policy "publications_photos_write_temp" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'publications');

drop policy if exists "publications_photos_delete_temp" on storage.objects;
create policy "publications_photos_delete_temp" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'publications');
