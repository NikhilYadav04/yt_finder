-- Recap Twin: people drop their YouTube Recap, we find the person whose Recap
-- overlaps theirs most, and count the other "top fans" of each creator here.
--
-- Same security model as 0001: tables in a private schema the Data API does not
-- expose; the server calls a few validated SECURITY DEFINER functions with the
-- publishable key. Functions return only fields people chose to make public
-- (items, nickname, opt-in handle, country) or aggregates. Never ip/token hashes.

create schema if not exists fanrank_private;
revoke all on schema fanrank_private from public, anon, authenticated;

create table if not exists fanrank_private.recaps (
  id uuid primary key default gen_random_uuid(),
  keys text[] not null,          -- normalized item keys, Recap order
  names text[] not null,         -- display names, parallel to keys
  badges text[] not null,        -- '' | 'top-fan' | 'early-sub', parallel to keys
  top_fan text[] not null default '{}', -- keys that carry a badge
  title text check (char_length(title) <= 60),
  country text check (country ~ '^[A-Z]{2}$'),
  nickname text check (char_length(nickname) between 1 and 20),
  handle text check (handle ~ '^[A-Za-z0-9_.]{1,30}$'),
  platform text check (platform in ('x','instagram','reddit','tiktok')),
  token_hash text not null check (char_length(token_hash) = 64),
  ip_hash text check (char_length(ip_hash) = 64),
  created_at timestamptz not null default now(),
  check (cardinality(keys) between 1 and 15),
  check (cardinality(names) = cardinality(keys)),
  check (cardinality(badges) = cardinality(keys))
);
create index if not exists recaps_keys_gin on fanrank_private.recaps using gin (keys);
create index if not exists recaps_top_fan_gin on fanrank_private.recaps using gin (top_fan);
create index if not exists recaps_created on fanrank_private.recaps (created_at);
create index if not exists recaps_ip on fanrank_private.recaps (ip_hash, created_at);

create table if not exists fanrank_private.channels (
  key text primary key check (char_length(key) between 1 and 60),
  channel_id text,
  title text,
  avatar_url text,
  subs bigint,
  fetched_at timestamptz not null default now()
);

alter table fanrank_private.recaps enable row level security;
alter table fanrank_private.channels enable row level security;

-- ---------------------------------------------------------------------------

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
  p_ip_hash text default null
) returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_n int := coalesce(cardinality(p_keys), 0);
  v_top text[];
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

  insert into fanrank_private.recaps (keys, names, badges, top_fan, title, country, nickname, handle, platform, token_hash, ip_hash)
  values (
    p_keys, p_names, p_badges, v_top,
    nullif(left(btrim(p_title), 60), ''),
    case when upper(p_country) ~ '^[A-Z]{2}$' then upper(p_country) end,
    nullif(left(btrim(p_nickname), 20), ''),
    case when p_handle ~ '^[A-Za-z0-9_.]{1,30}$' and p_platform in ('x','instagram','reddit','tiktok') then p_handle end,
    case when p_handle ~ '^[A-Za-z0-9_.]{1,30}$' and p_platform in ('x','instagram','reddit','tiktok') then p_platform end,
    p_token_hash, p_ip_hash
  ) returning id into v_id;

  return json_build_object('id', v_id, 'serial', (select count(*) from fanrank_private.recaps));
end;
$$;

-- Public view of one Recap (no hashes).
create or replace function public.rt_get(p_id uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'id', r.id, 'keys', r.keys, 'names', r.names, 'badges', r.badges, 'title', r.title,
    'country', r.country, 'nickname', r.nickname, 'handle', r.handle, 'platform', r.platform,
    'created_at', r.created_at
  )
  from fanrank_private.recaps r where r.id = p_id;
$$;

-- Twin candidates: the people sharing the most items with this Recap.
-- The server scores them precisely (lib/recap.ts matchScore) and picks the twin.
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
    select r.id, r.keys, r.names, r.badges, r.title, r.country, r.nickname, r.handle, r.platform, r.created_at,
           (select count(*) from unnest(r.keys) k where k = any(me.keys)) as shared
    from fanrank_private.recaps r, me
    where r.id <> p_id and r.keys && me.keys
    order by shared desc, r.created_at asc
    limit least(greatest(p_limit, 1), 300)
  ) c;
$$;

-- How many other people here share each item (and each Top Fan badge).
create or replace function public.rt_clubs(p_id uuid)
returns json
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select * from fanrank_private.recaps where id = p_id),
  items as (
    select k, n, b, ord from me, unnest(me.keys, me.names, me.badges) with ordinality as t(k, n, b, ord)
  )
  select coalesce(json_agg(json_build_object(
    'key', i.k, 'name', i.n, 'badge', i.b,
    'count', (select count(*) from fanrank_private.recaps r where r.id <> p_id and r.keys @> array[i.k]),
    'fans', case when i.b <> '' then (select count(*) from fanrank_private.recaps r where r.id <> p_id and r.top_fan @> array[i.k]) end
  ) order by i.ord), '[]'::json)
  from items i;
$$;

create or replace function public.rt_site_stats()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'total', (select count(*) from fanrank_private.recaps),
    'today', (select count(*) from fanrank_private.recaps where created_at > now() - interval '24 hours'),
    'trending', coalesce((
      select json_agg(t) from (
        select min(n) as name, count(*) as count
        from fanrank_private.recaps r, unnest(r.keys, r.names, r.badges) as x(k, n, b)
        where r.created_at > now() - interval '7 days' and x.b <> ''
        group by x.k order by count(*) desc limit 8
      ) t
    ), '[]'::json)
  );
$$;

create or replace function public.rt_delete(p_id uuid, p_token_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from fanrank_private.recaps where id = p_id and token_hash = p_token_hash;
  return found;
end;
$$;

-- Channel cache for YouTube Data API lookups (avatars, subscriber counts).
create or replace function public.rt_channel_get(p_keys text[])
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(json_agg(json_build_object('key', c.key, 'channel_id', c.channel_id, 'title', c.title, 'avatar_url', c.avatar_url, 'subs', c.subs)), '[]'::json)
  from fanrank_private.channels c where c.key = any(p_keys[1:20]);
$$;

create or replace function public.rt_channel_put(p_key text, p_channel_id text, p_title text, p_avatar_url text, p_subs bigint)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into fanrank_private.channels (key, channel_id, title, avatar_url, subs)
  values (
    left(p_key, 60),
    case when p_channel_id ~ '^UC[A-Za-z0-9_-]{22}$' then p_channel_id end,
    left(p_title, 100),
    case when p_avatar_url ~ '^https://yt3\.(ggpht|googleusercontent)\.com/' then left(p_avatar_url, 400) end,
    p_subs
  )
  on conflict (key) do update set channel_id = excluded.channel_id, title = excluded.title,
    avatar_url = excluded.avatar_url, subs = excluded.subs, fetched_at = now();
$$;

-- Lock down: only these entry points, only for the API roles.
do $$
declare f text;
begin
  foreach f in array array[
    'rt_submit(text[],text[],text[],text,text,text,text,text,text,text)',
    'rt_get(uuid)', 'rt_candidates(uuid,int)', 'rt_clubs(uuid)', 'rt_site_stats()',
    'rt_delete(uuid,text)', 'rt_channel_get(text[])', 'rt_channel_put(text,text,text,text,bigint)'
  ] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;
