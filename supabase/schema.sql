-- =========================================================
-- Jungle — Web Ormanı (v2.0)
-- Supabase PostgreSQL Şeması & Güvenli PIN RPC Fonksiyonları
--
-- Kurulum:
--   1. Supabase projenizde SQL Editor'ı açın.
--   2. Bu dosyanın tamamını yapıştırıp "Run" butonuna tıklayın.
--   3. Project Settings -> API bölümünden Project URL ve anon key
--      bilgilerini config.js dosyasına veya uygulama içindeki
--      "Bulut Ayarları" ekranına girin.
-- =========================================================

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.trees (
  id text primary key default gen_random_uuid()::text,
  island text not null default 'meadow'
    check (island ~ '^[a-z0-9][a-z0-9-]{0,23}$'),
  row integer not null check (row between -1000000 and 1000000),
  col integer not null check (col between -1000000 and 1000000),
  species text not null default 'pine'
    check (species in ('pine', 'sakura', 'oak', 'maple', 'cypress', 'palm', 'willow', 'cactus', 'bamboo', 'olive', 'baobab', 'ginkgo', 'campfire', 'lantern', 'signpost', 'pond')),
  owner_name text not null check (char_length(trim(owner_name)) between 1 and 60),
  tree_title text not null default '' check (char_length(tree_title) <= 40),
  website text not null default '' check (char_length(website) <= 200),
  email text not null default '' check (char_length(email) <= 120),
  note text not null default '' check (char_length(note) <= 180),
  pin_hash text not null default '',
  planted_at timestamptz not null default now(),
  unique (island, row, col)
);

create index if not exists idx_trees_island on public.trees (island);

-- Ham tabloda doğrudan anonim erişimi kapat (pin_hash dışarı sızmasın)
alter table public.trees enable row level security;
revoke all on public.trees from anon, authenticated;

-- Herkese açık salt okunur görünüm (pin_hash yerine has_pin boolean döner)
create or replace view public.trees_public as
select
  id,
  island,
  row,
  col,
  species,
  owner_name,
  tree_title,
  website,
  email,
  note,
  (pin_hash <> '') as has_pin,
  planted_at
from public.trees;

grant select on public.trees_public to anon, authenticated;

-- Yardımcı URL doğrulama
create or replace function public._jungle_clean_url(raw_url text)
returns text
language plpgsql
immutable
as $$
declare
  t text := trim(coalesce(raw_url, ''));
begin
  if t = '' then
    return '';
  end if;
  if t ~ '\s' then
    raise exception 'Geçerli bir web sitesi adresi girin.';
  end if;
  if t ~* '^[a-z][a-z0-9+.-]*:' and t !~* '^https?://' then
    raise exception 'Yalnızca http veya https adreslerine izin verilir.';
  end if;
  if t !~* '^https?://' then
    t := 'https://' || t;
  end if;
  if t !~* '^https?://([a-z0-9-]+\.)+[a-z]{2,}([:/?#].*)?$' and t !~* '^https?://localhost([:/?#].*)?$' then
    raise exception 'Geçerli bir web sitesi adresi girin.';
  end if;
  return left(t, 200);
end;
$$;

-- 1) Yeni fidan dik (isteğe bağlı bcrypt PIN korumalı)
create or replace function public.plant_tree(
  p_island text,
  p_row integer,
  p_col integer,
  p_species text,
  p_owner_name text,
  p_tree_title text default '',
  p_website text default '',
  p_email text default '',
  p_note text default '',
  p_pin text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_island text := coalesce(nullif(trim(p_island), ''), 'meadow');
  v_species text := case
    when p_species in ('pine', 'sakura', 'oak', 'maple', 'cypress', 'palm', 'willow', 'cactus', 'bamboo', 'olive', 'baobab', 'ginkgo', 'campfire', 'lantern', 'signpost', 'pond') then p_species
    else 'pine'
  end;
  v_owner text := trim(coalesce(p_owner_name, ''));
  v_website text := public._jungle_clean_url(p_website);
  v_email text := trim(coalesce(p_email, ''));
  v_pin text := trim(coalesce(p_pin, ''));
  v_pin_hash text := '';
  v_rec public.trees%rowtype;
begin
  if v_island !~ '^[a-z0-9][a-z0-9-]{0,23}$' then
    raise exception 'Geçersiz oda adı.';
  end if;
  if p_row is null or p_col is null or p_row < -1000000 or p_row > 1000000 or p_col < -1000000 or p_col > 1000000 then
    raise exception 'Alan koordinatı geçersiz.';
  end if;
  if char_length(v_owner) < 1 or char_length(v_owner) > 60 then
    raise exception 'Ad soyad zorunludur (en fazla 60 karakter).';
  end if;
  if v_email <> '' and (char_length(v_email) > 120 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$') then
    raise exception 'Geçerli bir e-posta adresi girin.';
  end if;
  if v_pin <> '' then
    if char_length(v_pin) < 4 or char_length(v_pin) > 16 then
      raise exception 'PIN kodu 4 ile 16 karakter arasında olmalıdır.';
    end if;
    v_pin_hash := crypt(v_pin, gen_salt('bf'));
  end if;

  insert into public.trees (
    island, row, col, species, owner_name, tree_title, website, email, note, pin_hash
  )
  values (
    v_island,
    p_row,
    p_col,
    v_species,
    v_owner,
    left(trim(coalesce(p_tree_title, '')), 40),
    v_website,
    v_email,
    left(trim(coalesce(p_note, '')), 180),
    v_pin_hash
  )
  returning * into v_rec;

  return jsonb_build_object(
    'id', v_rec.id,
    'island', v_rec.island,
    'row', v_rec.row,
    'col', v_rec.col,
    'species', v_rec.species,
    'ownerName', v_rec.owner_name,
    'treeTitle', v_rec.tree_title,
    'website', v_rec.website,
    'email', v_rec.email,
    'note', v_rec.note,
    'hasPin', (v_rec.pin_hash <> ''),
    'plantedAt', v_rec.planted_at
  );
exception
  when unique_violation then
    raise exception 'Bu alanda zaten bir ağaç bulunuyor.';
end;
$$;

-- 2) PIN doğrula
create or replace function public.verify_tree_pin(p_id text, p_pin text default '')
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select pin_hash into v_hash from public.trees where id = p_id;
  if not found then
    return false;
  end if;
  if v_hash = '' then
    return true;
  end if;
  return v_hash = crypt(trim(coalesce(p_pin, '')), v_hash);
end;
$$;

-- 3) PIN doğrulamasıyla ağacı güncelle
create or replace function public.update_tree_with_pin(
  p_id text,
  p_pin text default '',
  p_species text default 'pine',
  p_owner_name text default '',
  p_tree_title text default '',
  p_website text default '',
  p_email text default '',
  p_note text default '',
  p_new_pin text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_rec public.trees%rowtype;
  v_owner text := trim(coalesce(p_owner_name, ''));
  v_species text := case
    when p_species in ('pine', 'sakura', 'oak', 'maple', 'cypress', 'palm', 'willow', 'cactus', 'bamboo', 'olive', 'baobab', 'ginkgo', 'campfire', 'lantern', 'signpost', 'pond') then p_species
    else 'pine'
  end;
  v_website text := public._jungle_clean_url(p_website);
  v_email text := trim(coalesce(p_email, ''));
  v_new_pin text := trim(coalesce(p_new_pin, ''));
  v_next_hash text;
begin
  select * into v_rec from public.trees where id = p_id;
  if not found then
    raise exception 'Ağaç bulunamadı.';
  end if;

  if v_rec.pin_hash <> '' and v_rec.pin_hash <> crypt(trim(coalesce(p_pin, '')), v_rec.pin_hash) then
    raise exception 'PIN kodu hatalı.';
  end if;

  if char_length(v_owner) < 1 or char_length(v_owner) > 60 then
    raise exception 'Ad soyad zorunludur (en fazla 60 karakter).';
  end if;
  if v_email <> '' and (char_length(v_email) > 120 or v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$') then
    raise exception 'Geçerli bir e-posta adresi girin.';
  end if;

  v_next_hash := v_rec.pin_hash;
  if v_new_pin <> '' then
    if char_length(v_new_pin) < 4 or char_length(v_new_pin) > 16 then
      raise exception 'Yeni PIN kodu 4 ile 16 karakter arasında olmalıdır.';
    end if;
    v_next_hash := crypt(v_new_pin, gen_salt('bf'));
  end if;

  update public.trees
  set
    species = v_species,
    owner_name = v_owner,
    tree_title = left(trim(coalesce(p_tree_title, '')), 40),
    website = v_website,
    email = v_email,
    note = left(trim(coalesce(p_note, '')), 180),
    pin_hash = v_next_hash
  where id = p_id
  returning * into v_rec;

  return jsonb_build_object(
    'id', v_rec.id,
    'island', v_rec.island,
    'row', v_rec.row,
    'col', v_rec.col,
    'species', v_rec.species,
    'ownerName', v_rec.owner_name,
    'treeTitle', v_rec.tree_title,
    'website', v_rec.website,
    'email', v_rec.email,
    'note', v_rec.note,
    'hasPin', (v_rec.pin_hash <> ''),
    'plantedAt', v_rec.planted_at
  );
end;
$$;

-- 4) PIN doğrulamasıyla ağacı sil
create or replace function public.delete_tree_with_pin(p_id text, p_pin text default '')
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text;
begin
  select pin_hash into v_hash from public.trees where id = p_id;
  if not found then
    raise exception 'Ağaç bulunamadı.';
  end if;
  if v_hash <> '' and v_hash <> crypt(trim(coalesce(p_pin, '')), v_hash) then
    raise exception 'PIN kodu hatalı.';
  end if;
  delete from public.trees where id = p_id;
  return true;
end;
$$;

grant execute on function public.plant_tree(text, integer, integer, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.verify_tree_pin(text, text) to anon, authenticated;
grant execute on function public.update_tree_with_pin(text, text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.delete_tree_with_pin(text, text) to anon, authenticated;

-- Başlangıç örnek fidanları (10x10 kare orman adası)
insert into public.trees (id, island, row, col, species, owner_name, tree_title, website, email, note, planted_at)
values
  ('seed-1', 'meadow', 2, 3, 'pine', 'Deniz Kaya', 'Kuzey Çamı', 'https://denizkaya.dev', 'deniz@denizkaya.dev', 'Açık kaynak araçlar ve sade arayüzler.', now() - interval '12 days'),
  ('seed-2', 'meadow', 4, 6, 'oak', 'Mert Aydın', 'Bilge Meşe', 'https://mertaydin.net', 'mert@mertaydin.net', 'Bağımsız oyun geliştiricisi.', now() - interval '4 days'),
  ('seed-3', 'meadow', 6, 2, 'willow', 'Caner Öz', 'Gölge Söğüt', 'https://caneroz.io', 'caner@caneroz.io', 'Veri görselleştirme ve haritalar.', now() - interval '20 days'),
  ('seed-4', 'meadow', 2, 7, 'cypress', 'Emre Yıldız', 'Akdeniz Servisi', 'https://emreyildiz.me', 'emre@emreyildiz.me', 'Minimalist bloglar ve tipografi.', now() - interval '10 hours'),
  ('seed-5', 'meadow', 3, 5, 'sakura', 'Elif Demir', 'Bahar Fidanı', 'https://elifdesign.studio', 'merhaba@elifdesign.studio', 'İllüstrasyon ve dijital ürünler.', now() - interval '6 days'),
  ('seed-6', 'meadow', 5, 4, 'maple', 'Selin Arslan', 'Sonbahar Yaprağı', 'https://selinarslan.blog', 'selin@selinarslan.blog', 'Kitap notları ve fotoğrafçılık.', now() - interval '6 hours'),
  ('seed-7', 'meadow', 7, 6, 'palm', 'Zeynep Koç', 'Ege Palmiyesi', 'https://zeynepkoc.art', 'zeynep@zeynepkoc.art', 'Seramik ve dijital sanat atölyesi.', now() - interval '45 minutes'),
  ('seed-8', 'meadow', 6, 7, 'campfire', 'Orman Kampı', 'Kamp Ateşi', '', '', 'Gece sohbetleri ve sıcak ateş.', now() - interval '2 days')
on conflict (id) do nothing;
