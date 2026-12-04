-- Where twins are: approximate city (from Vercel IP geo headers, opt-out) and
-- coordinates rounded to ~10 km, used only server-side to compute the distance
-- between twins. Coordinates are never returned by rt_get.

alter table fanrank_private.recaps add column if not exists city text check (char_length(city) <= 60);
alter table fanrank_private.recaps add column if not exists lat real check (lat between -90 and 90);
alter table fanrank_private.recaps add column if not exists lon real check (lon between -180 and 180);

drop function if exists public.rt_submit(text[],text[],text[],text,text,text,text,text,text,text);

create or replace function public.rt_submit(
  p_keys text[],
  p_names text[],
  p_badges text[],
  p_token_hash text,
  p_title text default null,
  p_country text default null,
  p_nickname text default null,
  p_handle text default null,
  p_platform text default null,
  p_ip_hash text default null,
  p_city text default null,
  p_lat real default null,
  p_lon real default null
) returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_n int := coalesce(cardinality(p_keys), 0);
  v_top text[];
  v_handle_ok boolean := p_handle ~ '^[A-Za-z0-9_.]{1,30}$' and p_platform in ('x','instagram','reddit','tiktok');
begin
  if v_n < 1 or v_n > 15 or cardinality(p_names) <> v_n or cardinality(p_badges) <> v_n then
    raise exception 'bad_items';
  end if;
  if exists (select 1 from unnest(p_keys) k where k is null or char_length(k) not between 1 and 60)
     or exists (select 1 from unnest(p_names) n where n is null or char_length(n) not between 1 and 48)
     or exists (select 1 from unnest(p_badges) b where b is null or b not in ('', 'top-fan', 'early-sub')) then
    raise exception 'bad_items';
  end if;
  if p_ip_hash is not null and (
    select count(*) from fanrank_private.recaps
    where ip_hash = p_ip_hash and created_at > now() - interval '1 hour'
  ) >= 30 then
    raise exception 'rate_limited';
  end if;

  select coalesce(array_agg(distinct k), '{}') into v_top
  from unnest(p_keys, p_badges) as t(k, b) where b <> '';

  insert into fanrank_private.recaps (keys, names, badges, top_fan, title, country, nickname, handle, platform, token_hash, ip_hash, city, lat, lon)
  values (
    p_keys, p_names, p_badges, v_top,
    nullif(left(btrim(p_title), 60), ''),
    case when upper(p_country) ~ '^[A-Z]{2}$' then upper(p_country) end,
    nullif(left(btrim(p_nickname), 20), ''),
    case when v_handle_ok then p_handle end,
    case when v_handle_ok then p_platform end,
    p_token_hash, p_ip_hash,
    nullif(left(btrim(p_city), 60), ''),
    case when p_lat between -90 and 90 and p_lon between -180 and 180 then round(p_lat::numeric, 1)::real end,
    case when p_lat between -90 and 90 and p_lon between -180 and 180 then round(p_lon::numeric, 1)::real end
  ) returning id into v_id;

  return json_build_object('id', v_id, 'serial', (select count(*) from fanrank_private.recaps));
end;
$$;

-- Public view of one Recap: adds city, never coordinates.
create or replace function public.rt_get(p_id uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'id', r.id, 'keys', r.keys, 'names', r.names, 'badges', r.badges, 'title', r.title,
    'country', r.country, 'city', r.city, 'nickname', r.nickname, 'handle', r.handle, 'platform', r.platform,
    'created_at', r.created_at
  )
  from fanrank_private.recaps r where r.id = p_id;
$$;

-- Distance between two Recaps in km (great circle), or null. Coordinates stay inside.
create or replace function public.rt_distance(p_a uuid, p_b uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select round(6371 * 2 * asin(sqrt(
    power(sin(radians(b.lat - a.lat) / 2), 2) +
    cos(radians(a.lat)) * cos(radians(b.lat)) * power(sin(radians(b.lon - a.lon) / 2), 2)
  )))::int
  from fanrank_private.recaps a, fanrank_private.recaps b
  where a.id = p_a and b.id = p_b and a.lat is not null and b.lat is not null;
$$;

-- Candidates now include city (still no coordinates).
create or replace function public.rt_candidates(p_id uuid, p_limit int default 150)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select keys from fanrank_private.recaps where id = p_id)
  select coalesce(json_agg(c order by c.shared desc, c.created_at asc), '[]'::json)
  from (
    select r.id, r.keys, r.names, r.badges, r.title, r.country, r.city, r.nickname, r.handle, r.platform, r.created_at,
           (select count(*) from unnest(r.keys) k where k = any(me.keys)) as shared
    from fanrank_private.recaps r, me
    where r.id <> p_id and r.keys && me.keys
    order by shared desc, r.created_at asc
    limit least(greatest(p_limit, 1), 300)
  ) c;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'rt_submit(text[],text[],text[],text,text,text,text,text,text,text,text,real,real)',
    'rt_get(uuid)', 'rt_candidates(uuid,int)', 'rt_distance(uuid,uuid)'
  ] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
