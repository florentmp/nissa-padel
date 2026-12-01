-- NISSA PADEL — gestionnaire de médias (Storage + tables)

-- Bucket public en lecture, limité en taille et en formats
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do update set public = true, file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

-- Storage : les visiteurs lisent via l'URL publique ; seuls les administrateurs listent, importent, modifient, suppriment
create policy media_admin_select on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_admin());
create policy media_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
create policy media_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
create policy media_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  category text not null check (category in ('terrains', 'club', 'evenements', 'actualites', 'coaching', 'autres')),
  alt_text text not null check (length(trim(alt_text)) > 0 and length(alt_text) <= 200),
  caption text check (length(caption) <= 300),
  width int check (width > 0),
  height int check (height > 0),
  size_bytes int not null check (size_bytes > 0 and size_bytes <= 10485760),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif')),
  published boolean not null default true,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

-- Image principale de chaque emplacement du site + points de cadrage (en %) ordinateur / mobile
create table public.media_slots (
  slot_key text primary key,
  asset_id uuid references public.media_assets (id) on delete set null,
  focal_dx int not null default 50 check (focal_dx between 0 and 100),
  focal_dy int not null default 50 check (focal_dy between 0 and 100),
  focal_mx int not null default 50 check (focal_mx between 0 and 100),
  focal_my int not null default 50 check (focal_my between 0 and 100),
  updated_at timestamptz not null default now()
);

create table public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  gallery text not null check (gallery in ('terrains', 'club', 'evenements', 'actualites', 'coaching', 'autres')),
  asset_id uuid not null references public.media_assets (id) on delete cascade,
  position int not null default 0,
  unique (gallery, asset_id)
);
create index gallery_items_idx on public.gallery_items (gallery, position);

alter table public.media_assets enable row level security;
alter table public.media_slots enable row level security;
alter table public.gallery_items enable row level security;

create policy assets_read on public.media_assets for select using (published or public.is_admin());
create policy assets_write on public.media_assets for all using (public.is_admin()) with check (public.is_admin());
create policy slots_read on public.media_slots for select using (true);
create policy slots_write on public.media_slots for all using (public.is_admin()) with check (public.is_admin());
create policy gallery_read on public.gallery_items for select using (true);
create policy gallery_write on public.gallery_items for all using (public.is_admin()) with check (public.is_admin());

create trigger audit_media_assets after insert or update or delete on public.media_assets for each row execute function public.log_change();
create trigger audit_media_slots after insert or update or delete on public.media_slots for each row execute function public.log_change();
