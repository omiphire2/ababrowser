import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

function isAuthorizedAdmin(req: Request): boolean {
  const expected = process.env.ADMIN_SUPPORT_KEY || process.env.ADMIN_DASHBOARD_KEY;
  if (!expected) return true;
  const provided = req.headers.get('x-admin-key') || '';
  return provided === expected;
}

async function getAuthUser(req: Request, supabase: ReturnType<typeof getAdminSupabase>) {
  const auth = req.headers.get('authorization') || '';
  const token = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
  if (!token || !supabase) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

export async function GET(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    const user = await getAuthUser(req, supabase);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const kindFilter = (searchParams.get('kind') || '').trim();

    const [{ data: personal, error: pErr }, { data: broadcasts, error: bErr }, { data: reads }] =
      await Promise.all([
        supabase
          .from('notifications')
          .select('*')
          .eq('recipient_id', user.id)
          .order('created_at', { ascending: false })
          .limit(100),
        supabase
          .from('notifications')
          .select('*')
          .eq('is_broadcast', true)
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('notification_reads')
          .select('notification_id')
          .eq('user_id', user.id),
      ]);

    if (pErr) return NextResponse.json({ error: pErr.message }, { status: 500 });
    if (bErr) return NextResponse.json({ error: bErr.message }, { status: 500 });

    const readSet = new Set((reads || []).map((r: any) => r.notification_id));

    const merged = [
      ...(personal || []).map((n: any) => ({ ...n, is_read: Boolean(n.is_read) })),
      ...(broadcasts || []).map((n: any) => ({ ...n, is_read: readSet.has(n.id) })),
    ]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .filter((n) => (!kindFilter || kindFilter === 'all' ? true : n.kind === kindFilter));

    const unreadCount = merged.filter((n) => !n.is_read).length;

    return NextResponse.json({ notifications: merged, unreadCount });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to load notifications.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    const payload = await req.json();

    if (payload?.broadcast === true) {
      if (!isAuthorizedAdmin(req)) {
        return NextResponse.json({ error: 'Unauthorized admin broadcast.' }, { status: 401 });
      }
      const title = String(payload?.title || '').trim();
      const body = String(payload?.body || '').trim();
      const linkUrl = String(payload?.linkUrl || '/fast-browser').trim() || '/fast-browser';

      if (!title && !body) {
        return NextResponse.json({ error: 'Title or message body is required.' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('notifications')
        .insert({
          recipient_id: null,
          actor_id: null,
          kind: 'admin_broadcast',
          title: title || 'Admin Announcement',
          body: body || null,
          link_url: linkUrl,
          is_broadcast: true,
          is_read: false,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, notification: data });
    }

    const actor = await getAuthUser(req, supabase);
    if (!actor) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const kind = String(payload?.kind || '').trim();
    const validKinds = ['friend_request', 'follow_request', 'like', 'comment', 'post_alert'];
    if (!validKinds.includes(kind)) {
      return NextResponse.json({ error: 'Invalid notification kind.' }, { status: 400 });
    }

    const title = String(payload?.title || '').trim();
    const body = String(payload?.body || '').trim() || null;
    const linkUrl = String(payload?.linkUrl || '/fast-browser').trim() || '/fast-browser';

    if (kind === 'post_alert' && Array.isArray(payload?.recipientIds)) {
      const uniqueIds = Array.from(
        new Set(
          payload.recipientIds
            .map((id: any) => String(id || '').trim())
            .filter((id: string) => id && id !== actor.id)
        )
      );
      if (uniqueIds.length === 0) return NextResponse.json({ ok: true, inserted: 0 });

      const rows = uniqueIds.map((recipientId) => ({
        recipient_id: recipientId,
        actor_id: actor.id,
        kind: 'post_alert',
        title: title || 'New post from someone you follow',
        body,
        link_url: linkUrl,
        is_broadcast: false,
        is_read: false,
      }));

      const { error } = await supabase.from('notifications').insert(rows);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, inserted: rows.length });
    }

    const recipientId = String(payload?.recipientId || '').trim();
    if (!recipientId || recipientId === actor.id) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const { data, error } = await supabase
      .from('notifications')
      .insert({
        recipient_id: recipientId,
        actor_id: actor.id,
        kind,
        title: title || 'New activity',
        body,
        link_url: linkUrl,
        is_broadcast: false,
        is_read: false,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, notification: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to create notification.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    const user = await getAuthUser(req, supabase);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const { id, all, isBroadcast, broadcastIds, adminEdit, title, body, linkUrl } = await req.json();

    if (adminEdit) {
      if (!isAuthorizedAdmin(req)) {
        return NextResponse.json({ error: 'Unauthorized admin edit.' }, { status: 401 });
      }
      if (!id) return NextResponse.json({ error: 'Notification id is required.' }, { status: 400 });

      const updates: Record<string, any> = {};
      if (typeof title === 'string') updates.title = title.trim() || 'Admin Announcement';
      if (typeof body === 'string') updates.body = body.trim() || null;
      if (typeof linkUrl === 'string') updates.link_url = linkUrl.trim() || '/fast-browser';

      const { data, error } = await supabase
        .from('notifications')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true, notification: data });
    }

    if (all) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('recipient_id', user.id)
        .eq('is_read', false);

      if (Array.isArray(broadcastIds) && broadcastIds.length > 0) {
        const rows = broadcastIds.map((nid: string) => ({
          user_id: user.id,
          notification_id: nid,
        }));
        await supabase
          .from('notification_reads')
          .upsert(rows, { onConflict: 'user_id,notification_id' });
      }
      return NextResponse.json({ ok: true });
    }

    if (!id) return NextResponse.json({ error: 'Notification id is required.' }, { status: 400 });

    if (isBroadcast) {
      await supabase
        .from('notification_reads')
        .upsert({ user_id: user.id, notification_id: id }, { onConflict: 'user_id,notification_id' });
    } else {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id)
        .eq('recipient_id', user.id);
    }

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to update read status.' }, { status: 500 });
  }
}
export async function DELETE(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    if (!isAuthorizedAdmin(req)) {
      return NextResponse.json({ error: 'Unauthorized admin delete.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    let id = (searchParams.get('id') || '').trim();
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = String(body?.id || '').trim();
    }

    if (!id) {
      return NextResponse.json({ error: 'Notification id is required.' }, { status: 400 });
    }

    await supabase.from('notification_reads').delete().eq('notification_id', id);

    const { error } = await supabase.from('notifications').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true, deletedId: id });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to delete notification.' }, { status: 500 });
  }
}
