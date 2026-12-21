import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const deviceKey = String(body?.device_key || '').trim();
    if (!deviceKey) {
      return NextResponse.json({ error: 'device_key is required' }, { status: 400 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    const sub = body?.subscription || null;
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        device_key: deviceKey,
        user_id: body?.user_id || null,
        platform: body?.platform || 'web',
        endpoint: sub?.endpoint || null,
        p256dh: sub?.keys?.p256dh || null,
        auth: sub?.keys?.auth || null,
        fcm_token: body?.fcm_token || null,
        opt_in: Boolean(body?.opt_in),
        prompt_answered: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'device_key' }
    );

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to register' }, { status: 500 });
  }
}
