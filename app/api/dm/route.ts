import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

function makeRoomKey(a: string, b: string) {
  return [a, b].sort().join(':');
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
    if (!user) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get('users') || '').trim().replace(/^@/, '');
    const peerId = (searchParams.get('peerId') || '').trim();

    if (search) {
      const safe = search.replace(/[%_,]/g, '');
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .neq('id', user.id)
        .or(`username.ilike.%${safe}%,full_name.ilike.%${safe}%`)
        .limit(15);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ users: data || [] });
    }

    if (peerId) {
      const roomKey = makeRoomKey(user.id, peerId);
      const { data, error } = await supabase
        .from('direct_messages')
        .select('*')
        .eq('room_key', roomKey)
        .order('created_at', { ascending: true })
        .limit(200);

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ messages: data || [], roomKey });
    }

    const { data: rows, error } = await supabase
      .from('direct_messages')
      .select('*')
      .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order('created_at', { ascending: false })
      .limit(300);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const convMap = new Map<string, any>();
    for (const r of rows || []) {
      const otherId = r.sender_id === user.id ? r.recipient_id : r.sender_id;
      if (!convMap.has(otherId)) {
        convMap.set(otherId, {
          peer_id: otherId,
          last_message: r.is_deleted
            ? 'Message deleted'
            : r.body || (r.media_type ? `Sent a ${r.media_type}` : ''),
          last_sender_id: r.sender_id,
          last_at: r.created_at,
        });
      }
    }

    const peerIds = Array.from(convMap.keys());
    if (peerIds.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', peerIds);

      for (const p of profiles || []) {
        const entry = convMap.get(p.id);
        if (entry) {
          entry.username = p.username || '';
          entry.full_name = p.full_name || p.username || 'User';
          entry.avatar_url = p.avatar_url || null;
        }
      }
    }

    return NextResponse.json({ conversations: Array.from(convMap.values()) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to load chats.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    const user = await getAuthUser(req, supabase);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const { recipientId, body, mediaUrl, mediaType } = await req.json();
    const cleanBody = String(body || '').trim();
    const cleanMediaUrl = String(mediaUrl || '').trim() || null;
    const validType = ['image', 'video', 'audio'].includes(mediaType) ? mediaType : null;

    if (!recipientId || (!cleanBody && !cleanMediaUrl)) {
      return NextResponse.json({ error: 'Recipient and message or media required.' }, { status: 400 });
    }

    const roomKey = makeRoomKey(user.id, String(recipientId));
    const { data, error } = await supabase
      .from('direct_messages')
      .insert({
        room_key: roomKey,
        sender_id: user.id,
        recipient_id: recipientId,
        body: cleanBody || null,
        media_url: cleanMediaUrl,
        media_type: validType,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to send.' }, { status: 500 });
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

    const { id, body } = await req.json();
    const cleanBody = String(body || '').trim();
    if (!id || !cleanBody) {
      return NextResponse.json({ error: 'Message id and updated text required.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('direct_messages')
      .update({
        body: cleanBody,
        is_edited: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('sender_id', user.id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, message: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to edit.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const supabase = getAdminSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is required.' }, { status: 500 });
    }

    const user = await getAuthUser(req, supabase);
    if (!user) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = (searchParams.get('id') || '').trim();
    if (!id) return NextResponse.json({ error: 'Message id required.' }, { status: 400 });

    const { error } = await supabase
      .from('direct_messages')
      .update({
        body: null,
        media_url: null,
        media_type: null,
        is_deleted: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('sender_id', user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to delete.' }, { status: 500 });
  }
}
