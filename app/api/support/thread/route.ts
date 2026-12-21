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

async function getSignedInUser(req: Request, supabase: ReturnType<typeof getAdminSupabase>) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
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

    const { searchParams } = new URL(req.url);
    const inbox = searchParams.get('inbox') === '1';
    const userSearch = (searchParams.get('users') || '').trim().replace(/^@/, '');
    const isAdminView = searchParams.get('admin') === '1';
    const threadKeyParam = (searchParams.get('threadKey') || '').trim();

    if (userSearch) {
      if (!isAuthorizedAdmin(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const safe = userSearch.replace(/[%_,]/g, '');
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .or(`username.ilike.%${safe}%,full_name.ilike.%${safe}%`)
        .limit(12);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ users: data || [] });
    }

    if (inbox) {
      if (!isAuthorizedAdmin(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { data, error } = await supabase
        .from('support_messages')
        .select('*')
        .eq('chat_type', 'admin_support')
        .order('created_at', { ascending: false })
        .limit(400);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      const map = new Map<string, any>();
      for (const row of data || []) {
        const key = row.thread_key || (row.user_id ? `user:${row.user_id}` : `id:${row.id}`);
        if (!map.has(key)) {
          map.set(key, {
            thread_key: key,
            user_id: row.user_id ?? null,
            sender_name: row.sender_role === 'admin' ? '' : row.sender_name || 'User',
            sender_email: row.sender_role === 'admin' ? '' : row.sender_email || '',
            subject: row.subject || 'Admin Inquiry',
            last_message: row.message ?? row.body ?? '',
            last_sender_role: row.sender_role || 'user',
            last_at: row.created_at,
            unread_count: row.sender_role === 'admin' ? 0 : 1,
          });
        } else {
          const entry = map.get(key);
          if (!entry.sender_name && row.sender_role !== 'admin' && row.sender_name) {
            entry.sender_name = row.sender_name;
          }
          if (!entry.sender_email && row.sender_role !== 'admin' && row.sender_email) {
            entry.sender_email = row.sender_email;
          }
          if (row.sender_role !== 'admin' && entry.last_sender_role !== 'admin') {
            entry.unread_count += 1;
          }
        }
      }

      const threads = Array.from(map.values()).map((t) => ({
        ...t,
        sender_name: t.sender_name || 'User',
      }));

      return NextResponse.json({ threads });
    }

    let targetKey = threadKeyParam;

    if (isAdminView) {
      if (!isAuthorizedAdmin(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    } else {
      const user = await getSignedInUser(req, supabase);
      if (!user) {
        return NextResponse.json({ error: 'Please sign in to view your messages.' }, { status: 401 });
      }
      targetKey = `user:${user.id}`;
    }

    if (!targetKey) {
      return NextResponse.json({ error: 'threadKey is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('support_messages')
      .select('*')
      .eq('thread_key', targetKey)
      .order('created_at', { ascending: true })
      .limit(200);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ messages: data || [], threadKey: targetKey });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to load messages.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    const body = await req.json();
    const cleanMsg = String(body?.message || '').trim();
    const isAdminReply = body?.role === 'admin';

    if (!cleanMsg) {
      return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
    }

    let threadKey = String(body?.threadKey || '').trim();
    let userId: string | null = body?.targetUserId || null;
    let senderName = 'User';
    let senderEmail: string | null = null;

    if (isAdminReply) {
      if (!isAuthorizedAdmin(req)) {
        return NextResponse.json({ error: 'Unauthorized admin reply.' }, { status: 401 });
      }
      if (!threadKey) {
        return NextResponse.json({ error: 'threadKey is required.' }, { status: 400 });
      }
      senderName = 'Admin';
    } else {
      const user = await getSignedInUser(req, supabase);
      if (!user) {
        return NextResponse.json({ error: 'Please sign in before contacting admin.' }, { status: 401 });
      }
      userId = user.id;
      threadKey = `user:${user.id}`;
      senderName =
        String(body?.senderName || '').trim() ||
        (user.user_metadata?.full_name as string) ||
        user.email ||
        'User';
      senderEmail = user.email || null;
    }

    const payload: Record<string, any> = {
      thread_key: threadKey,
      user_id: userId,
      sender_name: senderName,
      sender_email: senderEmail,
      sender_role: isAdminReply ? 'admin' : 'user',
      subject: String(body?.subject || 'Admin Inquiry').trim() || 'Admin Inquiry',
      page_url: String(body?.pageUrl || '').trim() || null,
      chat_type: 'admin_support',
      message: cleanMsg,
    };

    let { data, error } = await supabase
      .from('support_messages')
      .insert(payload)
      .select('*')
      .single();

    if (error && /message/i.test(error.message)) {
      delete payload.message;
      payload.body = cleanMsg;
      const fallback = await supabase
        .from('support_messages')
        .insert(payload)
        .select('*')
        .single();
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, message: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to send message.' }, { status: 500 });
  }
}
