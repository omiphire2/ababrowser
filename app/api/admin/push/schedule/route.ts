import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing Supabase URL or service role key.');
  return createClient(url, key);
}

export async function GET() {
  try {
    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from('scheduled_push_jobs')
      .select('*')
      .in('status', ['pending', 'sent', 'failed'])
      .order('send_at', { ascending: true })
      .limit(25);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ jobs: data || [] });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to load schedules' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { mode, newsId, title, body, url, sendAt, userId } = await req.json();
    if (!title || !body || !sendAt) {
      return NextResponse.json({ error: 'title, body, and sendAt are required' }, { status: 400 });
    }

    const parsedDate = new Date(sendAt);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: 'Invalid sendAt date' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from('scheduled_push_jobs')
      .insert({
        created_by: userId || null,
        mode: mode || 'message',
        news_id: newsId || null,
        title: String(title).trim(),
        body: String(body).trim(),
        url: String(url || '/fast-browser').trim(),
        send_at: parsedDate.toISOString(),
        status: 'pending',
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true, job: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to schedule push' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { id, action } = await req.json();
    if (!id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

    const supabase = getAdminClient();
    if (action === 'cancel') {
      const { error } = await supabase
        .from('scheduled_push_jobs')
        .update({ status: 'cancelled' })
        .eq('id', id)
        .eq('status', 'pending');
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to update job' }, { status: 500 });
  }
}
