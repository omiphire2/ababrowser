alter table public.profiles
  add column if not exists hidden_profile_fields text[] not null default '{}'::text[];

create or replace function public.get_public_profile(target_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  p record;
  viewer_id uuid := auth.uid();
  is_owner boolean;
  hidden text[];
  result jsonb;
begin
  select * into p from public.profiles where id = target_user_id;
  if not found then
    return null;
  end if;

  is_owner := (viewer_id is not null and viewer_id = p.id);
  hidden := coalesce(p.hidden_profile_fields, '{}'::text[]);

  result := to_jsonb(p);

  if not is_owner then
    -- Always strip internal/auth-only columns if present
    result := result - 'email';

    if 'bio' = any(hidden) then result := jsonb_set(result, '{bio}', 'null'::jsonb); end if;
    if 'phone' = any(hidden) then result := jsonb_set(result, '{phone}', 'null'::jsonb); end if;
    if 'location' = any(hidden) then result := jsonb_set(result, '{location}', 'null'::jsonb); end if;
    if 'website' = any(hidden) then result := jsonb_set(result, '{website}', 'null'::jsonb); end if;
    if 'birthday' = any(hidden) then result := jsonb_set(result, '{birthday}', 'null'::jsonb); end if;
    if 'avatar_url' = any(hidden) then result := jsonb_set(result, '{avatar_url}', 'null'::jsonb); end if;
    if 'posts' = any(hidden) then result := jsonb_set(result, '{_hide_posts}', 'true'::jsonb); end if;
  end if;

  return result;
end;
$$;

grant execute on function public.get_public_profile(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
