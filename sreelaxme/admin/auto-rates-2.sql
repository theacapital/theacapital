-- Sree Laxme: automatic rate v2
-- 1) the newest entry always wins: a rate typed in the admin panel shows only until the next automatic update
-- 2) automatic update every hour from 9:30 am to 6:30 pm IST (was 3 times a day)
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
  -- the newest entry wins: a rate typed in the admin panel shows until the next automatic update
  select * into lastr from public.sl_rates order by rate_date desc, id desc limit 1;
  if found and lastr.rate_date = today and lastr.source = 'auto' then
    update public.sl_rates set gold24 = g24, gold22 = g22, gold18 = g18, silver = sv where id = lastr.id;
  else
    insert into public.sl_rates(rate_date, gold24, gold22, gold18, silver, source) values (today, g24, g22, g18, sv, 'auto');
  end if;
  m := format('saved: 22K %s, 18K %s, silver %s', g22, g18, sv);
  insert into public.sl_rate_log(ok, msg) values (true, m); return m;
end $$;

revoke all on function public.sl_rate_process() from public, anon, authenticated;

select cron.unschedule(jobname) from cron.job where jobname like 'sl-rate-%';
select cron.schedule('sl-rate-fetch-hourly', '0 4-13 * * *', 'select public.sl_rate_fetch()');
select cron.schedule('sl-rate-save-hourly',  '3 4-13 * * *', 'select public.sl_rate_process()');

-- fetch now (save it by running "select public.sl_rate_process();" about 15 seconds later)
select public.sl_rate_fetch();
