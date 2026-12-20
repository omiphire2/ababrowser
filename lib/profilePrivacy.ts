export const PRIVACY_FIELDS = [
  { key: 'bio', label: 'Bio' },
  { key: 'location', label: 'Location' },
  { key: 'phone', label: 'Phone' },
  { key: 'website', label: 'Website' },
  { key: 'birthday', label: 'Birthday' },
  { key: 'avatar_url', label: 'Profile Photo' },
  { key: 'posts', label: 'Posts History' },
] as const;

export type PrivacyFieldKey = (typeof PRIVACY_FIELDS)[number]['key'];

export function isFieldHidden(profile: any, key: PrivacyFieldKey, isOwner: boolean): boolean {
  if (isOwner) return false;
  const hidden: string[] = Array.isArray(profile?.hidden_profile_fields)
    ? profile.hidden_profile_fields
    : [];
  return hidden.includes(key) || Boolean(profile?._hide_posts && key === 'posts');
}
