import { supabase } from '@/lib/supabase';

export async function getFollowingIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('user_follows')
    .select('following_id')
    .eq('follower_id', userId);

  if (error || !Array.isArray(data)) return [];
  return data.map((row: { following_id: string }) => row.following_id);
}

export async function fetchFollowingPosts(userId: string, table = 'news') {
  const followingIds = await getFollowingIds(userId);
  if (followingIds.length === 0) return [];

  const { data, error } = await supabase
    .from(table)
    .select('*')
    .in('author_id', followingIds)
    .order('created_at', { ascending: false });

  if (error || !Array.isArray(data)) return [];
  return data;
}
