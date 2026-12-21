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
  if (!expected) return true; // Set ADMIN_SUPPORT_KEY in Vercel env to lock down /api/support/thread?admin=1
  const provided = req.headers.get('x-admin-key') || '';
  return provided === expected;
}

export async function GET(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    const { searchParams } = new URL(req.url);
    const threadKey = (searchParams.get('threadKey') || '').trim();
    const inbox = searchParams.get('inbox') === '1';

    if (inbox) {
      if (!isAuthorizedAdmin(req)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const { data, error } = await supabase
        .from('support_messages')
        .select('*')
        .eq('chat_type', 'admin_support')
        .order('created_at', { ascending: false })
        .limit(300);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      const map = new Map<string, any>();
      for (const row of data || []) {
        const key = row.thread_key || (row.user_id ? `user:${row.user_id}` : `id:${row.id}`);
        if (!map.has(key)) {
          map.set(key, {
            thread_key: key,
            user_id: row.user_id ?? null,
            sender_name: row.sender_name || 'Visitor',
            sender_email: row.sender_email || '',
            subject: row.subject || 'Admin Inquiry',
            last_message: row.message ?? row.body ?? '',
            last_sender_role: row.sender_role || 'user',
            last_at: row.created_at,
            unread_count: row.sender_role === 'admin' ? 0 : 1,
          });
        } else if (row.sender_role !== 'admin') {
          const entry = map.get(key);
          if (entry.last_sender_role !== 'admin') {
            entry.unread_count += 1;
          }
        }
      }

      return NextResponse.json({ threads: Array.from(map.values()) });
    }

    if (!threadKey) {
      return NextResponse.json({ error: 'threadKey is required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('support_messages')
      .select('*')
      .eq('thread_key', threadKey)
      .order('created_at', { ascending: true })
      .limit(200);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ messages: data || [] });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to load thread.' }, { status: 500 });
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
    const threadKey = String(body?.threadKey || '').trim();
    const isAdminReply = body?.role === 'admin';

    if (!cleanMsg || !threadKey) {
      return NextResponse.json({ error: 'threadKey and message are required.' }, { status: 400 });
    }

    if (isAdminReply && !isAuthorizedAdmin(req)) {
      return NextResponse.json({ error: 'Unauthorized admin reply.' }, { status: 401 });
    }

    const payload: Record<string, any> = {
      thread_key: threadKey,
      user_id: body?.userId || null,
      sender_name: isAdminReply
        ? 'Admin'
        : String(body?.senderName || '').trim() || 'Visitor',
      sender_email: isAdminReply ? null : String(body?.senderEmail || '').trim() || null,
      sender_role: isAdminReply ? 'admin' : body?.userId ? 'user' : 'guest',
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
