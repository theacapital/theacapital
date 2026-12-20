-- Sree Laxme: automatic daily Coimbatore rate (22K/24K/18K gold + silver per gram)
-- Fetches the public Coimbatore rate pages at 9:30 am, 12:00 pm and 4:00 pm IST and saves them in sl_rates.
-- A rate the admin enters by hand for a day always wins over the automatic one for that day.
create extension if not exists pg_net;
create extension if not exists pg_cron;

alter table public.sl_rates add column if not exists source text not null default 'admin';

create table if not exists public.sl_rate_req (kind text primary key, req_id bigint, at timestamptz not null default now());
alter table public.sl_rate_req enable row level security;

create table if not exists public.sl_rate_log (id bigint generated always as identity primary key, at timestamptz not null default now(), ok boolean not null, msg text);
alter table public.sl_rate_log enable row level security;
drop policy if exists "admin read rate log" on public.sl_rate_log;
create policy "admin read rate log" on public.sl_rate_log for select to authenticated using (public.sl_is_admin());
grant select on public.sl_rate_log to authenticated;

create or replace function public.sl_rate_fetch() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare h jsonb := '{"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36","Accept":"text/html"}';
begin
  insert into public.sl_rate_req(kind, req_id, at) values
    ('gold',   net.http_get(url := 'https://www.goodreturns.in/gold-rates/coimbatore.html',   headers := h, timeout_milliseconds := 20000), now()),
    ('silver', net.http_get(url := 'https://www.goodreturns.in/silver-rates/coimbatore.html', headers := h, timeout_milliseconds := 20000), now())
  on conflict (kind) do update set req_id = excluded.req_id, at = excluded.at;
end $$;

create or replace function public.sl_rate_clean(html text) returns text
language sql immutable as $$
  select regexp_replace(replace(replace(replace(regexp_replace(coalesce(html, ''), '<[^>]+>', ' ', 'g'),
         '&#8377;', '₹'), '&#x20b9;', '₹'), '&#x20B9;', '₹'), '\s+', ' ', 'g')
$$;

create or replace function public.sl_rate_process() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  gid bigint; sid bigint; gs int; ss int; gb text; sbody text; t text; u text;
  g24 numeric; g22 numeric; g18 numeric; sv numeric;
  today date := (now() at time zone 'Asia/Kolkata')::date;
  lastr record; m text;
begin
  select req_id into gid from public.sl_rate_req where kind = 'gold';
  select req_id into sid from public.sl_rate_req where kind = 'silver';
  select status_code, content into gs, gb from net._http_response where id = gid;
  select status_code, content into ss, sbody from net._http_response where id = sid;
  if coalesce(gs, 0) <> 200 or coalesce(ss, 0) <> 200 then
    m := format('fetch failed (gold %s, silver %s)', coalesce(gs::text, 'no reply'), coalesce(ss::text, 'no reply'));
    insert into public.sl_rate_log(ok, msg) values (false, m); return m;
  end if;
  t := public.sl_rate_clean(gb); u := public.sl_rate_clean(sbody);
  g24 := replace((regexp_match(t, '₹\s*([0-9,]+(?:\.[0-9]+)?)\s*per gram for 24 karat'))[1], ',', '')::numeric;
  g22 := replace((regexp_match(t, '₹\s*([0-9,]+(?:\.[0-9]+)?)\s*per gram for 22 karat'))[1], ',', '')::numeric;
  g18 := replace((regexp_match(t, '₹\s*([0-9,]+(?:\.[0-9]+)?)\s*per gram for 18 karat'))[1], ',', '')::numeric;
  sv  := replace((regexp_match(u, 'today is\s*₹\s*([0-9,]+(?:\.[0-9]+)?)\s*per gram'))[1], ',', '')::numeric;
  if g22 is null or sv is null or g22 not between 2000 and 60000 or sv not between 20 and 3000
     or (g24 is not null and g24 <= g22) or (g18 is not null and g18 >= g22) then
    m := format('could not read rates (22K %s, silver %s): page layout may have changed', g22, sv);
    insert into public.sl_rate_log(ok, msg) values (false, m); return m;
  end if;
  if exists (select 1 from public.sl_rates where rate_date = today and source = 'admin') then
    -- keep the shop's own numbers; only fill the boxes they left empty
    update public.sl_rates set gold24 = coalesce(gold24, g24), gold22 = coalesce(gold22, g22),
      gold18 = coalesce(gold18, g18), silver = coalesce(silver, sv)
      where rate_date = today and source = 'admin';
    m := format('kept the admin rate for today (market: 22K %s, 18K %s, silver %s)', g22, g18, sv);
    insert into public.sl_rate_log(ok, msg) values (true, m); return m;
  end if;
  select * into lastr from public.sl_rates order by rate_date desc, id desc limit 1;
  if found and lastr.rate_date = today and lastr.source = 'auto' then
    update public.sl_rates set gold24 = g24, gold22 = g22, gold18 = g18, silver = sv where id = lastr.id;
  else
    insert into public.sl_rates(rate_date, gold24, gold22, gold18, silver, source) values (today, g24, g22, g18, sv, 'auto');
  end if;
  m := format('saved: 22K %s, 18K %s, silver %s', g22, g18, sv);
  insert into public.sl_rate_log(ok, msg) values (true, m); return m;
end $$;

revoke all on function public.sl_rate_fetch() from public, anon, authenticated;
revoke all on function public.sl_rate_process() from public, anon, authenticated;

-- 9:30 am, 12:00 pm and 4:00 pm IST (cron runs in UTC); results are read 3 minutes later
select cron.schedule('sl-rate-fetch-0930',   '0 4 * * *',   'select public.sl_rate_fetch()');
select cron.schedule('sl-rate-save-0930',    '3 4 * * *',   'select public.sl_rate_process()');
select cron.schedule('sl-rate-fetch-1200',   '30 6 * * *',  'select public.sl_rate_fetch()');
select cron.schedule('sl-rate-save-1200',    '33 6 * * *',  'select public.sl_rate_process()');
select cron.schedule('sl-rate-fetch-1600',   '30 10 * * *', 'select public.sl_rate_fetch()');
select cron.schedule('sl-rate-save-1600',    '33 10 * * *', 'select public.sl_rate_process()');

-- first run now (the result is saved by running "select public.sl_rate_process();" about 10 seconds later)
select public.sl_rate_fetch();
