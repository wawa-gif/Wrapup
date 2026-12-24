-- Expand WrapUp gifts & gift_assets to support personal letters/documents,
-- larger videos (up to 100 MB), audio, photos, and any other safe keepsake file.

alter table public.gifts drop constraint if exists gifts_gift_type_check;
alter table public.gifts
  add constraint gifts_gift_type_check check (
    gift_type in (
      'letter',
      'photo',
      'photo_album',
      'video',
      'audio',
      'playlist',
      'digital_code',
      'external_link',
      'physical_gift',
      'mystery',
      'file'
    )
  );

alter table public.gift_assets drop constraint if exists gift_assets_asset_type_check;
alter table public.gift_assets
  add constraint gift_assets_asset_type_check check (
    asset_type in ('image', 'video', 'audio', 'document', 'file')
  );

alter table public.gift_assets
  add column if not exists file_name text,
  add column if not exists mime_type text,
  add column if not exists size_bytes bigint;

-- Allow safe uploaded letters, documents, videos (up to 100 MB), and archives in private bucket.
update storage.buckets
set
  public = false,
  file_size_limit = 104857600,
  allowed_mime_types = null
where id = 'gift-media';
