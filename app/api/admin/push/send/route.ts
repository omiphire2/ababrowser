import { NextResponse } from 'next/server';
import { createRequire } from 'module';
import { createClient } from '@supabase/supabase-js';

const require = createRequire(import.meta.url);

function getWebPush() {
  const webpush = require('web-push');
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@ababrowser.com';

  if (!publicKey || !privateKey) {
    throw new Error('Missing VAPID keys in environment variables.');
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  return webpush;
}

export async function POST(req: Request) {
  try {
    const { title, body, url, newsId, userId } = await req.json();
    if (!title || !body) {
      return NextResponse.json({ error: 'title and body are required' }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json(
        { error: 'Missing Supabase URL or service role key.' },
        { status: 500 }
      );
    }

    const webpush = getWebPush();
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: subs, error } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('opt_in', true)
      .not('endpoint', 'is', null);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const payload = JSON.stringify({
      title: String(title),
      body: String(body),
      url: String(url || '/fast-browser'),
    });

    let sent = 0;
    let failed = 0;

    for (const s of subs || []) {
      if (!s.endpoint || !s.p256dh || !s.auth) continue;
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          payload
        );
        sent += 1;
      } catch (err: any) {
        failed += 1;
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', s.id);
        }
      }
    }

    await supabase.from('push_campaigns').insert({
      created_by: userId || null,
      news_id: newsId || null,
      title: String(title),
      body: String(body),
      url: String(url || '/fast-browser'),
      sent_count: sent,
      failed_count: failed,
    });

    return NextResponse.json({ ok: true, sent, failed });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Push send failed' }, { status: 500 });
  }
}
