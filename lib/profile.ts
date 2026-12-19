import { supabase } from './supabase';

export type UserProfile = {
  id: string;
  username: string | null;
  full_name: string | null;
  phone: string | null;
  bio: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  face_verification_url: string | null;
  face_verified_at: string | null;
  x_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  youtube_url: string | null;
  website_url: string | null;
};

export function isProfileComplete(p: Partial<UserProfile> | null | undefined): boolean {
  if (!p) return false;
  return Boolean(
    p.username &&
      p.username.trim().length >= 3 &&
      p.full_name &&
      p.full_name.trim().length >= 2 &&
      p.phone &&
      p.phone.trim().length >= 7 &&
      p.bio &&
      p.bio.trim().length >= 5 &&
      p.face_verification_url &&
      p.face_verification_url.trim().length > 0
  );
}

export async function getCurrentProfile(): Promise<{ user: any; profile: UserProfile | null }> {
  const { data: auth } = await supabase.auth.getUser();
  const user = auth?.user || null;
  if (!user) return { user: null, profile: null };

  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  return { user, profile: (data as UserProfile) || null };
}
