import { supabase } from '@/lib/supabase';

async function getBearerHeaders(): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) return {};
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function notifyUserEvent(params: {
  kind: 'friend_request' | 'follow_request' | 'like' | 'comment';
  recipientId: string;
  title: string;
  body?: string;
  linkUrl?: string;
}) {
  if (!params.recipientId) return;
  const headers = await getBearerHeaders();
  if (!headers.Authorization) return;

  await fetch('/api/notifications', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      kind: params.kind,
      recipientId: params.recipientId,
      title: params.title,
      body: params.body || null,
      linkUrl: params.linkUrl || '/fast-browser/notifications',
    }),
  }).catch(() => {});
}

export async function notifyPostSubscribers(params: {
  creatorId: string;
  creatorName: string;
  postTitle: string;
  linkUrl?: string;
}) {
  if (!params.creatorId) return;
  const headers = await getBearerHeaders();
  if (!headers.Authorization) return;

  const recipientIds = new Set<string>();

  try {
    const { data, error } = await supabase
      .from('user_follows')
      .select('*')
      .or(`creator_id.eq.${params.creatorId},following_id.eq.${params.creatorId},target_user_id.eq.${params.creatorId}`);

    if (!error && Array.isArray(data)) {
      for (const row of data) {
        const enabled =
          row.notify_posts ??
          row.post_alerts ??
          row.alerts_enabled ??
          row.notify ??
          true;
        if (enabled === false) continue;
        const uid = row.follower_id || row.subscriber_id || row.user_id;
        if (uid && uid !== params.creatorId) {
          recipientIds.add(String(uid));
        }
      }
    }
  } catch {}

  const ids = Array.from(recipientIds);
  if (ids.length === 0) return;

  await fetch('/api/notifications', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      kind: 'post_alert',
      recipientIds: ids,
      title: `${params.creatorName} published a new post`,
      body: params.postTitle,
      linkUrl: params.linkUrl || '/fast-browser',
    }),
  }).catch(() => {});
}
export async function resolvePostAuthorId(post: any): Promise<string> {
  const direct = post?.author_id || post?.user_id || post?.creator_id || '';
  if (direct) return String(direct);

  const email = String(post?.author_email || '').trim();
  if (email) {
    try {
      const { data } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', email)
        .limit(1)
        .maybeSingle();
      if (data?.id) return String(data.id);
    } catch {}
  }

  return '';
}
