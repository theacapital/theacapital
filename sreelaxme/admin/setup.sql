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
-- table privileges (new Supabase projects don't grant these automatically; RLS policies above still decide who can do what)
grant usage on schema public to anon, authenticated;
grant select on public.sl_items, public.sl_rates, public.sl_content to anon, authenticated;
grant insert, update, delete on public.sl_items, public.sl_rates, public.sl_content to authenticated;
grant select on public.sl_admins to authenticated;
grant usage, select on all sequences in schema public to authenticated;

insert into public.sl_items (zone,position,name,category,metal,weight,image_url,seed_slug) values
('bridal',0,'Filigree Panel Bridal Necklace','Bridal Jewellery','22K · 916 gold','','img/p/filigree-panel-bridal-necklace.webp','bridal-temple-set'),
('bridal',1,'Lakshmi Kasu Malai','Bridal Jewellery','22K · 916 gold','','img/p/lakshmi-kasu-malai.webp','lakshmi-kasu-malai'),
('bridal',2,'Manga Malai','Bridal Jewellery','22K · 916 gold','','img/p/manga-malai.webp','manga-malai'),
('bridal',3,'Filigree Tassel Collar','Bridal Jewellery','22K · 916 gold','','img/p/filigree-tassel-collar.webp','filigree-tassel-collar'),
('bridal',4,'Oddiyanam','Bridal Jewellery','22K · 916 gold','approx. 110 g','img/oddiyanam.webp','oddiyanam'),
('bridal',5,'Bridal Jhumka','Bridal Jewellery','22K · 916 gold','approx. 14 g (pair)','img/bridal-jhumka.webp','bridal-jhumka'),
('necklace',0,'Ruby Addigai','Necklaces','22K · 916 gold','','img/p/ruby-addigai.webp','ruby-addigai'),
('necklace',1,'Emerald Necklace','Necklaces','22K · 916 gold','','img/p/emerald-necklace.webp','emerald-necklace'),
('necklace',2,'Peacock Choker','Necklaces','22K · 916 gold','','img/p/peacock-choker.webp','gold-beads-necklace'),
('necklace',3,'Lotus Enamel Necklace','Necklaces','22K · 916 gold','','img/p/lotus-enamel-necklace.webp','lotus-enamel-necklace'),
('necklace',4,'Star Motif Necklace','Necklaces','22K · 916 gold','','img/p/star-motif-necklace.webp','star-motif-necklace'),
('necklace',5,'Twist Necklace with Gold Drops','Necklaces','22K · 916 gold','','img/p/twist-necklace-with-gold-drops.webp','twist-necklace-with-gold-drops'),
('haram',0,'Ruby & Pearl Haram','Haram','22K · 916 gold','','img/p/ruby-pearl-haram.webp','temple-haram'),
('haram',1,'Peacock Emerald Haram','Haram','22K · 916 gold','','img/p/peacock-emerald-haram.webp','long-kasu-haram'),
('haram',2,'Lotus Enamel Haram','Haram','22K · 916 gold','','img/p/lotus-enamel-haram.webp','lotus-enamel-haram'),
('haram',3,'Three-Line Beads Haram','Haram','22K · 916 gold','','img/p/three-line-beads-haram.webp','three-line-beads-haram'),
('haram',4,'Filigree Long Haram','Haram','22K · 916 gold','','img/p/filigree-long-haram.webp','filigree-long-haram'),
('haram',5,'Chevron Geometric Haram','Haram','22K · 916 gold','','img/p/chevron-geometric-haram.webp','chevron-geometric-haram'),
('haram',6,'Lakshmi Temple Haram','Haram','22K · 916 gold','','img/p/lakshmi-temple-haram.webp','lakshmi-temple-haram'),
('haram',7,'Lakshmi Kasu Haram','Haram','22K · 916 gold','','img/p/lakshmi-kasu-haram.webp','lakshmi-kasu-haram'),
('haram',8,'Gold Bud Mala Haram','Haram','22K · 916 gold','','img/p/gold-bud-mala-haram.webp','gold-bud-mala-haram'),
('haram',9,'Pearl Mango Haram','Haram','22K · 916 gold','','img/p/pearl-mango-haram.webp','pearl-mango-haram'),
('earrings',0,'Ruby & Pearl Jhumka','Earrings','22K · 916 gold','','img/p/ruby-pearl-jhumka.webp','bridal-jhumka'),
('earrings',1,'Peacock Jhumka','Earrings','22K · 916 gold','','img/p/peacock-jhumka.webp','temple-jhumka'),
('earrings',2,'Ruby & Pearl Chandbali','Earrings','22K · 916 gold','','img/p/ruby-pearl-chandbali.webp','chandbali'),
('earrings',3,'Filigree Chandbali','Earrings','22K · 916 gold','','img/p/filigree-chandbali.webp','filigree-chandbali'),
('earrings',4,'Jaali Chandbali','Earrings','22K · 916 gold','','img/p/jaali-chandbali.webp','jaali-chandbali'),
('earrings',5,'Lotus Enamel Drops','Earrings','22K · 916 gold','','img/p/lotus-enamel-drops.webp','lotus-enamel-drops'),
('earrings',6,'Emerald Flower Drops','Earrings','22K · 916 gold','','img/p/emerald-flower-drops.webp','ruby-drops'),
('earrings',7,'Crescent Hoop Earrings','Earrings','22K · 916 gold','','img/p/crescent-hoop-earrings.webp','crescent-hoop-earrings'),
('earrings',8,'Twist Tassel Earrings','Earrings','22K · 916 gold','','img/p/twist-tassel-earrings.webp','twist-tassel-earrings'),
('earrings',9,'Two-Tone Link Drops','Earrings','22K · 916 gold','','img/p/two-tone-link-drops.webp','two-tone-link-drops'),
('earrings',10,'Gold Flower Studs','Earrings','22K · 916 gold','approx. 4 g (pair)','img/gold-flower-studs.webp','gold-flower-studs'),
('earrings',11,'Ruby Mookuthi','Nose Pins','22K · 916 gold','approx. 0.5 g','img/ruby-mookuthi.webp','ruby-mookuthi'),
('earrings',12,'Emerald Mookuthi','Nose Pins','22K · 916 gold','approx. 0.5 g','img/emerald-mookuthi.webp','emerald-mookuthi'),
('bangles',0,'Peacock Nakshi Kada','Bangles & Kada','22K · 916 gold','','img/p/peacock-nakshi-kada.webp','gold-kada'),
('bangles',1,'Lotus Enamel Kada','Bangles & Kada','22K · 916 gold','','img/p/lotus-enamel-kada.webp','lotus-enamel-kada'),
('bangles',2,'Ruby & Pearl Kada','Bangles & Kada','22K · 916 gold','','img/p/ruby-pearl-kada.webp','stone-bangles'),
('bangles',3,'Elephant Head Kada','Bangles & Kada','22K · 916 gold','','img/p/elephant-head-kada.webp','elephant-head-kada'),
('bangles',4,'Geometric Jaali Kada','Bangles & Kada','22K · 916 gold','','img/p/geometric-jaali-kada.webp','geometric-jaali-kada'),
('bangles',5,'Filigree Broad Bangles','Bangles & Kada','22K · 916 gold','','img/p/filigree-broad-bangles.webp','broad-antique-bangles'),
('bangles',6,'Emerald Flower Bangles','Bangles & Kada','22K · 916 gold','','img/p/emerald-flower-bangles.webp','emerald-flower-bangles'),
('bangles',7,'Wave-Cut Bangles','Bangles & Kada','22K · 916 gold','','img/p/wave-cut-bangles.webp','wave-cut-bangles'),
('bangles',8,'Braided & Bead Bangles','Bangles & Kada','22K · 916 gold','','img/p/braided-bead-bangles.webp','plain-gold-bangles'),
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
('rings',4,'Two-Tone Hammered Bracelet','Bracelets','22K · 916 gold','','img/p/two-tone-hammered-bracelet.webp','gold-link-bracelet'),
('rings',5,'Lakshmi Pendant','Pendants','22K · 916 gold','approx. 6 g','img/lakshmi-pendant.webp','lakshmi-pendant'),
('rings',6,'Ruby Leaf Pendant','Pendants','22K · 916 gold','approx. 4 g','img/ruby-leaf-pendant.webp','ruby-leaf-pendant'),
('chains',0,'Rope Chain','Chains','22K · 916 gold','','img/p/rope-chain.webp','rope-chain'),
('chains',1,'Peacock Mugappu Chain','Chains','22K · 916 gold','','img/p/peacock-mugappu-chain.webp','box-chain'),
('chains',2,'Curb Chain with Textured Bars','Chains','22K · 916 gold','','img/p/curb-chain-with-textured-bars.webp','bold-curb-chain'),
('chains',3,'Two-Tone Link Chain','Chains','22K · 916 gold','','img/p/two-tone-link-chain.webp','two-tone-link-chain'),
('chains',4,'Layered Chain with Pendant','Pendants','22K · 916 gold','','img/p/layered-chain-with-pendant.webp','layered-chain-with-pendant'),
('chains',5,'Franco Chain','Chains','22K · 916 gold','','img/p/franco-chain.webp','franco-chain'),
('chains',6,'Herringbone Chain','Chains','22K · 916 gold','','img/p/herringbone-chain.webp','herringbone-chain'),
('chains',7,'Mesh Weave Chain','Chains','22K · 916 gold','','img/p/mesh-weave-chain.webp','mesh-weave-chain'),
('chains',8,'Filigree Ball Chain','Chains','22K · 916 gold','','img/p/filigree-ball-chain.webp','filigree-ball-chain'),
('chains',9,'Hammered Paperclip Chain','Chains','22K · 916 gold','','img/p/hammered-paperclip-chain.webp','hammered-paperclip-chain'),
('chains',10,'Thali Kodi','Thali & Mangalsutra','22K · 916 gold','approx. 40 g','img/thali-kodi.webp','thali-kodi'),
('chains',11,'Gold Kolusu','Anklets','22K · 916 gold','approx. 30 g (pair)','img/gold-kolusu.webp','gold-kolusu'),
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
select id from auth.users where email = 'sreelaxme@theacapital.in'
on conflict do nothing;
-- Sree Laxme: 30 new jewellery photos (rings, bracelets, bangles, pendants)
update public.sl_items set image_url='img/p/ruby-stone-ring.webp' where zone='rings' and name='Ruby Stone Ring';
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',7,'Filigree Star Ring','Rings','22K · 916 gold','','img/p/filigree-star-ring.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',8,'Lotus Ghungroo Ring','Rings','22K · 916 gold','','img/p/lotus-ghungroo-ring.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',9,'Lotus Enamel Ring','Rings','22K · 916 gold','','img/p/lotus-enamel-ring.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',10,'Wave Band Ring','Rings','22K · 916 gold','','img/p/wave-band-ring.webp');
update public.sl_items set image_url='img/p/gents-plate-ring.webp' where zone='rings' and name='Gents Plate Ring';
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',11,'Emerald Stone Ring','Rings','22K · 916 gold','','img/p/emerald-stone-ring.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',12,'Filigree Dome Ring','Rings','22K · 916 gold','','img/p/filigree-dome-ring.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',13,'Peacock Signet Ring','Rings','22K · 916 gold','','img/p/peacock-signet-ring.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',14,'Twisted Bead Band','Rings','22K · 916 gold','','img/p/twisted-bead-band.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('bangles',9,'Ruby & Pearl Bangle','Bangles & Kada','22K · 916 gold','','img/p/ruby-pearl-bangle.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',15,'Peacock Ghungroo Bracelet','Bracelets','22K · 916 gold','','img/p/peacock-ghungroo-bracelet.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',16,'Filigree Panel Bracelet','Bracelets','22K · 916 gold','','img/p/filigree-panel-bracelet.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',17,'Hammered Oval Link Bracelet','Bracelets','22K · 916 gold','','img/p/hammered-oval-link-bracelet.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',18,'Filigree Ball Bracelet','Bracelets','22K · 916 gold','','img/p/filigree-ball-bracelet.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('bangles',10,'Lotus Enamel Bangle','Bangles & Kada','22K · 916 gold','','img/p/lotus-enamel-bangle.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',19,'Emerald Flower Bracelet','Bracelets','22K · 916 gold','','img/p/emerald-flower-bracelet.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',20,'Chevron Link Bracelet','Bracelets','22K · 916 gold','','img/p/chevron-link-bracelet.webp');
update public.sl_items set image_url='img/p/lakshmi-pendant.webp' where zone='rings' and name='Lakshmi Pendant';
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',21,'Wave Link Bracelet','Bracelets','22K · 916 gold','','img/p/wave-link-bracelet.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',22,'Lakshmi Kasu Bracelet','Bracelets','22K · 916 gold','','img/p/lakshmi-kasu-bracelet.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',23,'Lakshmi Kasu Pendant','Pendants','22K · 916 gold','','img/p/lakshmi-kasu-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',24,'Emerald Flower Pendant','Pendants','22K · 916 gold','','img/p/emerald-flower-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',25,'Filigree Disc Pendant','Pendants','22K · 916 gold','','img/p/filigree-disc-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',26,'Crescent Star Pendant','Pendants','22K · 916 gold','','img/p/crescent-star-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',27,'Ruby & Pearl Peacock Pendant','Pendants','22K · 916 gold','','img/p/ruby-pearl-peacock-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',28,'Lotus Enamel Pendant','Pendants','22K · 916 gold','','img/p/lotus-enamel-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',29,'Two-Tone Geometric Pendant','Pendants','22K · 916 gold','','img/p/two-tone-geometric-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',30,'Twin Peacock Pendant','Pendants','22K · 916 gold','','img/p/twin-peacock-pendant.webp');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) values ('rings',31,'Teardrop Cut-Work Pendant','Pendants','22K · 916 gold','','img/p/teardrop-cut-work-pendant.webp');

-- Sree Laxme: 20 more real photos (necklace sets, bridal sets, haram, nose pins)
update public.sl_items set image_url='img/p/ruby-mookuthi.webp' where zone='earrings' and name='Ruby Mookuthi';
update public.sl_items set image_url='img/p/emerald-mookuthi.webp' where zone='earrings' and name='Emerald Mookuthi';
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'haram',10,'Lakshmi Pearl Haram Set','Haram','22K · 916 gold','','img/p/lakshmi-pearl-haram-set.webp' where not exists (select 1 from public.sl_items where zone='haram' and name='Lakshmi Pearl Haram Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'necklace',6,'Filigree Bead Necklace','Necklaces','22K · 916 gold','','img/p/filigree-bead-necklace.webp' where not exists (select 1 from public.sl_items where zone='necklace' and name='Filigree Bead Necklace');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'necklace',7,'Lotus Enamel Necklace Set','Necklaces','22K · 916 gold','','img/p/lotus-enamel-necklace-set.webp' where not exists (select 1 from public.sl_items where zone='necklace' and name='Lotus Enamel Necklace Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'necklace',8,'Peacock Necklace Set','Necklaces','22K · 916 gold','','img/p/peacock-necklace-set.webp' where not exists (select 1 from public.sl_items where zone='necklace' and name='Peacock Necklace Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'necklace',9,'Ruby & Pearl Choker Set','Necklaces','22K · 916 gold','','img/p/ruby-pearl-choker-set.webp' where not exists (select 1 from public.sl_items where zone='necklace' and name='Ruby & Pearl Choker Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'necklace',10,'Emerald Bead Necklace Set','Necklaces','22K · 916 gold','','img/p/emerald-bead-necklace-set.webp' where not exists (select 1 from public.sl_items where zone='necklace' and name='Emerald Bead Necklace Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'bridal',6,'Lakshmi Temple Bridal Set','Bridal Jewellery','22K · 916 gold','','img/p/lakshmi-temple-bridal-set.webp' where not exists (select 1 from public.sl_items where zone='bridal' and name='Lakshmi Temple Bridal Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'bridal',7,'Bead Choker & Layered Haram Set','Bridal Jewellery','22K · 916 gold','','img/p/bead-choker-layered-haram-set.webp' where not exists (select 1 from public.sl_items where zone='bridal' and name='Bead Choker & Layered Haram Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'bridal',8,'Filigree Choker & Haram Set','Bridal Jewellery','22K · 916 gold','','img/p/filigree-choker-haram-set.webp' where not exists (select 1 from public.sl_items where zone='bridal' and name='Filigree Choker & Haram Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'bridal',9,'Lakshmi Kasu Bridal Set','Bridal Jewellery','22K · 916 gold','','img/p/lakshmi-kasu-bridal-set.webp' where not exists (select 1 from public.sl_items where zone='bridal' and name='Lakshmi Kasu Bridal Set');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',13,'Lakshmi Coin Nose Pin','Nose Pins','22K · 916 gold','','img/p/lakshmi-coin-nose-pin.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Lakshmi Coin Nose Pin');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',14,'Filigree Disc Nose Pin','Nose Pins','22K · 916 gold','','img/p/filigree-disc-nose-pin.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Filigree Disc Nose Pin');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',15,'Pearl Flower Nose Pin','Nose Pins','22K · 916 gold','','img/p/pearl-flower-nose-pin.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Pearl Flower Nose Pin');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',16,'Lotus Enamel Nose Pin','Nose Pins','22K · 916 gold','','img/p/lotus-enamel-nose-pin.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Lotus Enamel Nose Pin');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',17,'Two-Tone Triangle Nose Pin','Nose Pins','22K · 916 gold','','img/p/two-tone-triangle-nose-pin.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Two-Tone Triangle Nose Pin');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',18,'Wave Nose Pin','Nose Pins','22K · 916 gold','','img/p/wave-nose-pin.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Wave Nose Pin');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',19,'Gold Nath Nose Ring','Nose Pins','22K · 916 gold','','img/p/gold-nath-nose-ring.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Gold Nath Nose Ring');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',20,'Bridal Nath with Chain','Nose Pins','22K · 916 gold','','img/p/bridal-nath-with-chain.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Bridal Nath with Chain');

-- Sree Laxme: 10 more real photos (earrings, pendants, bracelets, kada, anklet, baby set, ring)
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'earrings',21,'Star Stud Earrings','Earrings','22K · 916 gold','','img/p/star-stud-earrings.webp' where not exists (select 1 from public.sl_items where zone='earrings' and name='Star Stud Earrings');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'rings',32,'Lotus Heart Pendant Chain','Pendants','22K · 916 gold','','img/p/lotus-heart-pendant-chain.webp' where not exists (select 1 from public.sl_items where zone='rings' and name='Lotus Heart Pendant Chain');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'rings',33,'Flower Ghungroo Bracelet','Bracelets','22K · 916 gold','','img/p/flower-ghungroo-bracelet.webp' where not exists (select 1 from public.sl_items where zone='rings' and name='Flower Ghungroo Bracelet');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'rings',34,'Lakshmi Coin Charm Bracelet','Bracelets','22K · 916 gold','','img/p/lakshmi-coin-charm-bracelet.webp' where not exists (select 1 from public.sl_items where zone='rings' and name='Lakshmi Coin Charm Bracelet');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'rings',35,'Floral Black Stone Pendant','Pendants','22K · 916 gold','','img/p/floral-black-stone-pendant.webp' where not exists (select 1 from public.sl_items where zone='rings' and name='Floral Black Stone Pendant');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'rings',36,'Butterfly Ring','Rings','22K · 916 gold','','img/p/butterfly-ring.webp' where not exists (select 1 from public.sl_items where zone='rings' and name='Butterfly Ring');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'rings',37,'Lotus Enamel Bracelet','Bracelets','22K · 916 gold','','img/p/lotus-enamel-bracelet.webp' where not exists (select 1 from public.sl_items where zone='rings' and name='Lotus Enamel Bracelet');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'bangles',11,'Floral Screw Kada Pair','Bangles & Kada','22K · 916 gold','','img/p/floral-screw-kada-pair.webp' where not exists (select 1 from public.sl_items where zone='bangles' and name='Floral Screw Kada Pair');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'chains',12,'Flower Ghungroo Anklet','Anklets','22K · 916 gold','','img/p/flower-ghungroo-anklet.webp' where not exists (select 1 from public.sl_items where zone='chains' and name='Flower Ghungroo Anklet');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'kids',5,'Baby Cuff, Bracelet & Bell Chain Set','Baby Jewellery','22K · 916 gold','','img/p/baby-cuff-bracelet-bell-chain-set.webp' where not exists (select 1 from public.sl_items where zone='kids' and name='Baby Cuff, Bracelet & Bell Chain Set');

-- Sree Laxme: 10 real silver photos
update public.sl_items set image_url='img/p/silver-rope-chain.webp' where zone='silver' and name='Silver Rope Chain';
update public.sl_items set image_url='img/p/silver-kolusu.webp' where zone='silver' and name='Silver Kolusu';
update public.sl_items set image_url='img/p/silver-metti.webp' where zone='silver' and name='Silver Metti';
update public.sl_items set image_url='img/p/silver-bracelet.webp' where zone='silver' and name='Silver Bracelet';
update public.sl_items set image_url='img/p/silver-bangles.webp' where zone='silver' and name='Silver Bangles';
update public.sl_items set image_url='img/p/silver-jhumka.webp' where zone='silver' and name='Silver Jhumka';
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'silver',7,'Silver Floral Hoop Earrings','Silver Earrings','Silver','','img/p/silver-floral-hoop-earrings.webp' where not exists (select 1 from public.sl_items where zone='silver' and name='Silver Floral Hoop Earrings');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'silver',8,'Silver Signet Ring','Silver Rings','Silver','','img/p/silver-signet-ring.webp' where not exists (select 1 from public.sl_items where zone='silver' and name='Silver Signet Ring');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'silver',9,'Silver Curb Chain','Silver Chains','Silver','','img/p/silver-curb-chain.webp' where not exists (select 1 from public.sl_items where zone='silver' and name='Silver Curb Chain');
insert into public.sl_items (zone,position,name,category,metal,weight,image_url) select 'silver',10,'Silver Filigree Ghungroo Kolusu','Silver Anklets','Silver','','img/p/silver-filigree-ghungroo-kolusu.webp' where not exists (select 1 from public.sl_items where zone='silver' and name='Silver Filigree Ghungroo Kolusu');
