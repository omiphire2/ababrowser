import { NextResponse } from 'next/server';
import { createRequire } from 'module';
import { createClient } from '@supabase/supabase-js';

const require = createRequire(import.meta.url);

function getWebPush() {
  const webpush = require('web-push');
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:admin@ababrowser.com';
  if (!publicKey || !privateKey) throw new Error('Missing VAPID keys.');
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return webpush;
}

export async function GET(req: Request) {
  try {
    const secret = process.env.CRON_SECRET;
    if (secret) {
      const authHeader = req.headers.get('authorization');
      if (authHeader !== `Bearer ${secret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      return NextResponse.json({ error: 'Missing Supabase credentials' }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, serviceKey);
    const nowIso = new Date().toISOString();

    const { data: dueJobs, error: jobsErr } = await supabase
      .from('scheduled_push_jobs')
      .select('*')
      .eq('status', 'pending')
      .lte('send_at', nowIso)
      .order('send_at', { ascending: true })
      .limit(20);

    if (jobsErr) return NextResponse.json({ error: jobsErr.message }, { status: 500 });
    if (!dueJobs || dueJobs.length === 0) {
      return NextResponse.json({ ok: true, processed: 0 });
    }

    const { data: subs, error: subsErr } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('opt_in', true)
      .not('endpoint', 'is', null);

    if (subsErr) return NextResponse.json({ error: subsErr.message }, { status: 500 });

    const webpush = getWebPush();
    let processed = 0;

    for (const job of dueJobs) {
      let sent = 0;
      let failed = 0;
      const payload = JSON.stringify({
        title: job.title,
        body: job.body,
        url: job.url || '/fast-browser',
      });

      for (const s of subs || []) {
        if (!s.endpoint || !s.p256dh || !s.auth) continue;
        try {
          await webpush.sendNotification(
            { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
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
        created_by: job.created_by,
        news_id: job.news_id,
        title: job.title,
        body: job.body,
        url: job.url || '/fast-browser',
        sent_count: sent,
        failed_count: failed,
      });

      await supabase
        .from('scheduled_push_jobs')
        .update({
          status: sent > 0 || (subs || []).length === 0 ? 'sent' : 'failed',
          sent_count: sent,
          failed_count: failed,
          sent_at: new Date().toISOString(),
        })
        .eq('id', job.id);

      processed += 1;
    }

    return NextResponse.json({ ok: true, processed });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Cron push failed' }, { status: 500 });
  }
}
