export const LOCKED_PUBLIC_FIELDS = ['username', 'full_name'] as const;

export const PRIVACY_FIELDS = [
  { key: 'phone', label: 'Phone Number' },
  { key: 'website_url', label: 'Website Link' },
  { key: 'bio', label: 'Bio / Info' },
  { key: 'avatar_url', label: 'Profile Photo' },
  { key: 'banner_url', label: 'Banner Image' },
  { key: 'socials', label: 'Social Links (X, IG, TikTok, YT)' },
  { key: 'posts', label: 'My Posts' },
  { key: 'friends', label: 'Friends List' },
  { key: 'alerts', label: 'Post Alerts' },
] as const;

export type PrivacyFieldKey = (typeof PRIVACY_FIELDS)[number]['key'];

export function isFieldHidden(profile: any, key: PrivacyFieldKey, isOwner: boolean): boolean {
  if (isOwner) return false;
  const hidden: string[] = Array.isArray(profile?.hidden_profile_fields)
    ? profile.hidden_profile_fields
    : [];
  if (hidden.includes(key)) return true;
  if (key === 'phone' && hidden.includes('phone_number')) return true;
  if (key === 'website_url' && hidden.includes('website')) return true;
  if (key === 'socials' && Boolean(profile?._hide_socials)) return true;
  if (key === 'posts' && (hidden.includes('posts') || Boolean(profile?._hide_posts))) return true;
  if (key === 'friends' && (hidden.includes('friends') || Boolean(profile?._hide_friends))) return true;
  if (key === 'alerts' && (hidden.includes('alerts') || Boolean(profile?._hide_alerts))) return true;
  return false;
}
