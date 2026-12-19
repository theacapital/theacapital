-- Sree Laxme Jewellery: admin panel schema
create table if not exists public.sl_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.sl_admins enable row level security;

create or replace function public.sl_is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sl_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.sl_is_admin() from public;
grant execute on function public.sl_is_admin() to anon, authenticated;

create policy "admins see themselves" on public.sl_admins for select to authenticated
  using (user_id = (select auth.uid()));

-- daily rates: one row per save, newest wins
create table if not exists public.sl_rates (
  id bigint generated always as identity primary key,
  rate_date date not null default current_date,
  gold24 numeric(10,2), gold22 numeric(10,2), gold18 numeric(10,2), silver numeric(10,2),
  created_at timestamptz not null default now()
);
alter table public.sl_rates enable row level security;
create policy "public read rates" on public.sl_rates for select to anon, authenticated using (true);
create policy "admin add rates" on public.sl_rates for insert to authenticated with check (public.sl_is_admin());
create policy "admin edit rates" on public.sl_rates for update to authenticated using (public.sl_is_admin()) with check (public.sl_is_admin());
create policy "admin delete rates" on public.sl_rates for delete to authenticated using (public.sl_is_admin());

-- jewellery pieces shown in each showroom section
create table if not exists public.sl_items (
  id uuid primary key default gen_random_uuid(),
  zone text not null,
  position int not null default 0,
  name text not null,
  category text not null,
  metal text not null default '',
  weight text not null default '',
  image_url text not null default '',
  seed_slug text,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
create index if not exists sl_items_zone_pos on public.sl_items(zone, position);
alter table public.sl_items enable row level security;
create policy "public read items" on public.sl_items for select to anon, authenticated using (true);
create policy "admin add items" on public.sl_items for insert to authenticated with check (public.sl_is_admin());
create policy "admin edit items" on public.sl_items for update to authenticated using (public.sl_is_admin()) with check (public.sl_is_admin());
create policy "admin delete items" on public.sl_items for delete to authenticated using (public.sl_is_admin());

-- website text blocks (key -> text)
create table if not exists public.sl_content (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.sl_content enable row level security;
create policy "public read content" on public.sl_content for select to anon, authenticated using (true);
create policy "admin add content" on public.sl_content for insert to authenticated with check (public.sl_is_admin());
create policy "admin edit content" on public.sl_content for update to authenticated using (public.sl_is_admin()) with check (public.sl_is_admin());
create policy "admin delete content" on public.sl_content for delete to authenticated using (public.sl_is_admin());

-- photo storage (public to view, admin to change)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sl-images', 'sl-images', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;
create policy "admin upload sl images" on storage.objects for insert to authenticated
  with check (bucket_id = 'sl-images' and public.sl_is_admin());
create policy "admin update sl images" on storage.objects for update to authenticated
  using (bucket_id = 'sl-images' and public.sl_is_admin());
create policy "admin delete sl images" on storage.objects for delete to authenticated
  using (bucket_id = 'sl-images' and public.sl_is_admin());

-- starting jewellery list (the 66 pieces on the site today)
insert into public.sl_items (zone,position,name,category,metal,weight,image_url,seed_slug) values
('bridal',0,'Bridal Temple Set','Bridal Jewellery','22K · 916 gold','approx. 96 g','img/bridal-temple-set.webp','bridal-temple-set'),
('bridal',1,'Lakshmi Kasu Malai','Bridal Jewellery','22K · 916 gold','approx. 48 g','img/lakshmi-kasu-malai.webp','lakshmi-kasu-malai'),
('bridal',2,'Manga Malai','Bridal Jewellery','22K · 916 gold','approx. 56 g','img/manga-malai.webp','manga-malai'),
('bridal',3,'Oddiyanam','Bridal Jewellery','22K · 916 gold','approx. 110 g','img/oddiyanam.webp','oddiyanam'),
('bridal',4,'Bridal Jhumka','Bridal Jewellery','22K · 916 gold','approx. 14 g (pair)','img/bridal-jhumka.webp','bridal-jhumka'),
('necklace',0,'Ruby Addigai','Necklaces','22K · 916 gold','approx. 32 g','img/ruby-addigai.webp','ruby-addigai'),
('necklace',1,'Emerald Necklace','Necklaces','22K · 916 gold','approx. 30 g','img/emerald-necklace.webp','emerald-necklace'),
('necklace',2,'Gold Beads Necklace','Necklaces','22K · 916 gold','approx. 26 g','img/gold-beads-necklace.webp','gold-beads-necklace'),
('necklace',3,'Pearl Necklace','Necklaces','22K gold · pearls','approx. 24 g','img/pearl-necklace.webp','pearl-necklace'),
('haram',0,'Temple Haram','Haram','22K · 916 gold','approx. 64 g','img/temple-haram.webp','temple-haram'),
('haram',1,'Long Kasu Haram','Haram','22K · 916 gold','approx. 72 g','img/long-kasu-haram.webp','long-kasu-haram'),
('haram',2,'Pearl Haram','Haram','22K gold · pearls','approx. 38 g','img/pearl-haram.webp','pearl-haram'),
('earrings',0,'Temple Jhumka','Earrings','22K · 916 gold','approx. 12 g (pair)','img/temple-jhumka.webp','temple-jhumka'),
('earrings',1,'Chandbali','Earrings','22K · 916 gold','approx. 14 g (pair)','img/chandbali.webp','chandbali'),
('earrings',2,'Ruby Drops','Earrings','22K · 916 gold','approx. 6 g (pair)','img/ruby-drops.webp','ruby-drops'),
('earrings',3,'Gold Flower Studs','Earrings','22K · 916 gold','approx. 4 g (pair)','img/gold-flower-studs.webp','gold-flower-studs'),
('earrings',4,'Ruby Mookuthi','Nose Pins','22K · 916 gold','approx. 0.5 g','img/ruby-mookuthi.webp','ruby-mookuthi'),
('earrings',5,'Emerald Mookuthi','Nose Pins','22K · 916 gold','approx. 0.5 g','img/emerald-mookuthi.webp','emerald-mookuthi'),
('bangles',0,'Plain Gold Bangles','Bangles & Kada','22K · 916 gold','approx. 40 g (set of 4)','img/plain-gold-bangles.webp','plain-gold-bangles'),
('bangles',1,'Stone Bangles','Bangles & Kada','22K · 916 gold','approx. 32 g (pair)','img/stone-bangles.webp','stone-bangles'),
('bangles',2,'Broad Antique Bangles','Bangles & Kada','22K · 916 gold','approx. 46 g (pair)','img/broad-antique-bangles.webp','broad-antique-bangles'),
('bangles',3,'Gold Kada','Bangles & Kada','22K · 916 gold','approx. 30 g','img/gold-kada.webp','gold-kada'),
('silverart',0,'Silver Coins','Silver Coins','999 silver','10 g, 20 g, 50 g','img/silver-coins.webp','silver-coins'),
('silverart',1,'Silver Bars','Silver Bars','999 silver','100 g and up','img/silver-bars.webp','silver-bars'),
('silverart',2,'Kuthuvilakku','Pooja Articles','Silver','','img/kuthuvilakku.webp','kuthuvilakku'),
('silverart',3,'Pooja Thattu','Pooja Articles','Silver','','img/pooja-thattu.webp','pooja-thattu'),
('silverart',4,'Kumkum Box','Silver Gifts','Silver','','img/kumkum-box.webp','kumkum-box'),
('silverart',5,'Tumbler & Bowl Set','Silver Utensils','Silver','','img/tumbler-bowl-set.webp','tumbler-bowl-set'),
('rings',0,'Ruby Stone Ring','Rings','22K · 916 gold','approx. 5 g','img/ruby-stone-ring.webp','ruby-stone-ring'),
('rings',1,'Navaratna Ring','Rings','22K · 916 gold','approx. 6 g','img/navaratna-ring.webp','navaratna-ring'),
('rings',2,'Gents Plate Ring','Rings','22K · 916 gold','approx. 8 g','img/gents-plate-ring.webp','gents-plate-ring'),
('rings',3,'Couple Bands','Rings','22K · 916 gold','approx. 7 g (pair)','img/couple-bands.webp','couple-bands'),
('rings',4,'Gold Link Bracelet','Bracelets','22K · 916 gold','approx. 14 g','img/gold-link-bracelet.webp','gold-link-bracelet'),
('rings',5,'Lakshmi Pendant','Pendants','22K · 916 gold','approx. 6 g','img/lakshmi-pendant.webp','lakshmi-pendant'),
('rings',6,'Ruby Leaf Pendant','Pendants','22K · 916 gold','approx. 4 g','img/ruby-leaf-pendant.webp','ruby-leaf-pendant'),
('chains',0,'Rope Chain','Chains','22K · 916 gold','approx. 16 g','img/rope-chain.webp','rope-chain'),
('chains',1,'Box Chain','Chains','22K · 916 gold','approx. 12 g','img/box-chain.webp','box-chain'),
('chains',2,'Bold Curb Chain','Chains','22K · 916 gold','approx. 32 g','img/bold-curb-chain.webp','bold-curb-chain'),
('chains',3,'Thali Kodi','Thali & Mangalsutra','22K · 916 gold','approx. 40 g','img/thali-kodi.webp','thali-kodi'),
('chains',4,'Mangalsutra','Thali & Mangalsutra','22K gold · black beads','approx. 12 g','img/mangalsutra.webp','mangalsutra'),
('chains',5,'Gold Kolusu','Anklets','22K · 916 gold','approx. 30 g (pair)','img/gold-kolusu.webp','gold-kolusu'),
('diamond',0,'Solitaire Ring','Diamond Rings','18K gold · diamonds','','img/solitaire-ring.webp','solitaire-ring'),
('diamond',1,'Diamond Studs','Diamond Earrings','18K gold · diamonds','','img/diamond-studs.webp','diamond-studs'),
('diamond',2,'Diamond Necklace','Diamond Necklaces','18K gold · diamonds','','img/diamond-necklace.webp','diamond-necklace'),
('diamond',3,'Diamond Pendant','Diamond Pendants','18K gold · diamonds','','img/diamond-pendant.webp','diamond-pendant'),
('diamond',4,'Diamond Bangle','Diamond Bangles','18K gold · diamonds','','img/diamond-bangle.webp','diamond-bangle'),
('diamond',5,'Tennis Bracelet','Diamond Bracelets','18K gold · diamonds','','img/tennis-bracelet.webp','tennis-bracelet'),
('diamond',6,'Diamond Station Chain','Diamond Chains','18K gold · diamonds','','img/diamond-station-chain.webp','diamond-station-chain'),
('diamond',7,'Bridal Diamond Set','Bridal Diamond Sets','18K gold · diamonds','','img/bridal-diamond-set.webp','bridal-diamond-set'),
('diamond',8,'Diamond Mookuthi','Diamond Nose Pins','18K gold · diamonds','','img/diamond-mookuthi.webp','diamond-mookuthi'),
('silver',0,'Silver Rope Chain','Silver Chains','Silver','','img/silver-rope-chain.webp','silver-rope-chain'),
('silver',1,'Silver Kolusu','Silver Anklets','Silver','approx. 60 g (pair)','img/silver-kolusu.webp','silver-kolusu'),
('silver',2,'Silver Metti','Metti / Toe Rings','Silver','approx. 8 g (pair)','img/silver-metti.webp','silver-metti'),
('silver',3,'Silver Stone Ring','Silver Rings','Silver','','img/silver-stone-ring.webp','silver-stone-ring'),
('silver',4,'Silver Bracelet','Silver Bracelets','Silver','','img/silver-bracelet.webp','silver-bracelet'),
('silver',5,'Silver Bangles','Silver Bangles','Silver','','img/silver-bangles.webp','silver-bangles'),
('silver',6,'Silver Jhumka','Silver Earrings','Silver','','img/silver-jhumka.webp','silver-jhumka'),
('vault',0,'1 g Gold Coin','Gold Coin 22 carat','22K · 916 gold','1 g','img/1-g-gold-coin.webp','1-g-gold-coin'),
('vault',1,'2 g Gold Coin','Gold Coin 22 carat','22K · 916 gold','2 g','img/2-g-gold-coin.webp','2-g-gold-coin'),
('vault',2,'4 g Gold Coin','Gold Coin 22 carat','22K · 916 gold','4 g','img/4-g-gold-coin.webp','4-g-gold-coin'),
('vault',3,'8 g Gold Coin','Gold Coin 22 carat','22K · 916 gold','8 g','img/8-g-gold-coin.webp','8-g-gold-coin'),
('kids',0,'Baby Bangles','Baby Jewellery','22K · 916 gold','approx. 8 g (pair)','img/baby-bangles.webp','baby-bangles'),
('kids',1,'Kids'' Heart Chain','Baby Jewellery','22K · 916 gold','approx. 4 g','img/kids-heart-chain.webp','kids-heart-chain'),
('kids',2,'Karugamani Bracelet','Baby Jewellery','22K gold · black beads','approx. 3 g','img/karugamani-bracelet.webp','karugamani-bracelet'),
('kids',3,'Kids'' Studs','Baby Jewellery','22K · 916 gold','approx. 1.5 g (pair)','img/kids-studs.webp','kids-studs'),
('kids',4,'Baby Kolusu','Baby Jewellery','Silver','approx. 20 g (pair)','img/baby-kolusu.webp','baby-kolusu');

-- make the shop's login an admin (run AFTER adding the user in Authentication > Users)
insert into public.sl_admins (user_id)
select id from auth.users where email = 'sl9566558813@theacapital.in'
on conflict do nothing;
