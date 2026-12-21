import { NextResponse } from 'next/server';
import { createRequire } from 'module';
import { createClient } from '@supabase/supabase-js';

const require = createRequire(import.meta.url);

function getWebPush() {
  const webpush = require('web-push');
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subj = process.env.VAPID_SUBJECT || 'mailto:admin@ababrowser.com';
  if (!pub || !priv) throw new Error('Missing VAPID keys.');
  webpush.setVapidDetails(subj, pub, priv);
  return webpush;
}

export async function POST(req: Request) {
  try {
    const { authorId, authorName, title, url } = await req.json();
    if (!authorId || !title) {
      return NextResponse.json({ error: 'authorId and title required' }, { status: 400 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const { data: follows, error: fErr } = await supabase
      .from('user_follows')
      .select('follower_id')
      .eq('following_id', authorId);

    if (fErr) return NextResponse.json({ error: fErr.message }, { status: 500 });
    const followerIds = (follows || []).map((r: any) => r.follower_id).filter(Boolean);
    if (followerIds.length === 0) return NextResponse.json({ ok: true, sent: 0 });

    const { data: subs, error: sErr } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .in('user_id', followerIds)
      .eq('opt_in', true)
      .not('endpoint', 'is', null);

    if (sErr) return NextResponse.json({ error: sErr.message }, { status: 500 });

    const webpush = getWebPush();
    const payload = JSON.stringify({
      title: `${authorName || 'Someone you follow'} posted`,
      body: String(title).slice(0, 160),
      url: String(url || '/fast-browser'),
    });

    let sent = 0;
    for (const s of subs || []) {
      if (!s.endpoint || !s.p256dh || !s.auth) continue;
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          payload
        );
        sent += 1;
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await supabase.from('push_subscriptions').delete().eq('id', s.id);
        }
      }
    }

    return NextResponse.json({ ok: true, sent });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Follower push failed' }, { status: 500 });
  }
}
