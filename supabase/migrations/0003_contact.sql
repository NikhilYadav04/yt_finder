-- Let the owner of a Recap add or change their nickname/handle after the reveal.
-- Requires the delete token that only the owner's browser holds.
create or replace function public.rt_set_contact(
  p_id uuid,
  p_token_hash text,
  p_handle text,
  p_platform text,
  p_nickname text default null
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ok boolean := p_handle ~ '^[A-Za-z0-9_.]{1,30}$' and p_platform in ('x','instagram','reddit','tiktok');
begin
  update fanrank_private.recaps set
    handle = case when v_ok then p_handle end,
    platform = case when v_ok then p_platform end,
    nickname = coalesce(nullif(left(btrim(p_nickname), 20), ''), nickname)
  where id = p_id and token_hash = p_token_hash;
  return found;
end;
$$;

revoke all on function public.rt_set_contact(uuid,text,text,text,text) from public;
grant execute on function public.rt_set_contact(uuid,text,text,text,text) to anon, authenticated;
