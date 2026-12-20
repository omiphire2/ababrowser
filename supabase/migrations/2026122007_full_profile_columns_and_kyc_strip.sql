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
    -- Always strip KYC, financial, auth, and face-verification fields for non-owners
    result := result
      - 'email'
      - 'face_verification_url'
      - 'face_snapshot_url'
      - 'face_signature'
      - 'face_verified_at'
      - 'nin'
      - 'personal_address'
      - 'bank_code'
      - 'account_number'
      - 'recipient_code'
      - 'bank_account_name'
      - 'permit_or_cac_ref'
      - 'shop_proof_url'
      - 'cac_cert_url'
      - 'wallet_balance_ngn'
      - 'total_earned_ngn'
      - 'available_balance'
      - 'trial_used'
      - 'trial_seconds_used'
      - 'trial_started_at'
      - 'confirmed_by_admin';

    -- Username and full_name stay public; everything else is owner-toggleable
    if 'avatar_url' = any(hidden) then
      result := jsonb_set(result, '{avatar_url}', 'null'::jsonb);
    end if;
    if 'banner_url' = any(hidden) then
      result := jsonb_set(result, '{banner_url}', 'null'::jsonb);
    end if;
    if 'phone' = any(hidden) or 'phone_number' = any(hidden) then
      result := jsonb_set(result, '{phone}', 'null'::jsonb);
      result := jsonb_set(result, '{phone_number}', 'null'::jsonb);
      result := jsonb_set(result, '{whatsapp}', 'null'::jsonb);
    end if;
    if 'bio' = any(hidden) then
      result := jsonb_set(result, '{bio}', 'null'::jsonb);
    end if;
    if 'website_url' = any(hidden) or 'website' = any(hidden) then
      result := jsonb_set(result, '{website_url}', 'null'::jsonb);
    end if;
    if 'socials' = any(hidden) then
      result := jsonb_set(result, '{_hide_socials}', 'true'::jsonb);
      result := jsonb_set(result, '{x_url}', 'null'::jsonb);
      result := jsonb_set(result, '{twitter_url}', 'null'::jsonb);
      result := jsonb_set(result, '{instagram_url}', 'null'::jsonb);
      result := jsonb_set(result, '{facebook_url}', 'null'::jsonb);
      result := jsonb_set(result, '{tiktok_url}', 'null'::jsonb);
      result := jsonb_set(result, '{youtube_url}', 'null'::jsonb);
      result := jsonb_set(result, '{whatsapp}', 'null'::jsonb);
    end if;
    if 'posts' = any(hidden) then
      result := jsonb_set(result, '{_hide_posts}', 'true'::jsonb);
    end if;
    if 'friends' = any(hidden) then
      result := jsonb_set(result, '{_hide_friends}', 'true'::jsonb);
    end if;
    if 'alerts' = any(hidden) then
      result := jsonb_set(result, '{_hide_alerts}', 'true'::jsonb);
    end if;
  end if;

  return result;
end;
$$;

grant execute on function public.get_public_profile(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
