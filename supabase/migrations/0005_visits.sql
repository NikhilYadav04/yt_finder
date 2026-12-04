-- Visitor counter for the top banner: one row per (hashed IP, day), so reloads
-- and repeat visits the same day don't inflate it. Only a salted hash is stored.

create table if not exists fanrank_private.visits (
  ip_hash text not null check (char_length(ip_hash) = 64),
  day date not null default current_date,
  primary key (ip_hash, day)
);
alter table fanrank_private.visits enable row level security;

create or replace function public.rt_visit(p_ip_hash text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into fanrank_private.visits (ip_hash) values (p_ip_hash)
  on conflict do nothing;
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
    'visits', (select count(*) from fanrank_private.visits),
    'visitsToday', (select count(*) from fanrank_private.visits where day = current_date),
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

revoke all on function public.rt_visit(text) from public;
grant execute on function public.rt_visit(text) to anon, authenticated;
revoke all on function public.rt_site_stats() from public;
grant execute on function public.rt_site_stats() to anon, authenticated;
