import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const COOKIE_NAME = 'aba_vid';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getSupabase() { {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

function parseCookies(req: Request): Record<string, string> {
  const raw = req.headers.get('cookie') || '';
  const out: Record<string, string> = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

function buildViewerKey(req: Request, cookieVid: string): string {
  const salt = process.env.VIEW_HASH_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || 'aba-views';
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    '';
  const ua = req.headers.get('user-agent') || '';
  const basis = cookieVid || `${ip}|${ua}`;
  return crypto.createHash('sha256').update(`${salt}:${basis}`).digest('hex');
}

export async function GET(req: Request) {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 500 });
    }

    const { searchParams } = new URL(req.url);
    const id = (searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Post id is required.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('news_posts')
      .select('id, views_count')
      .eq('id', id)
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ id, viewsCount: Number(data?.views_count ?? 0) });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to read views.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = getSupabase();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase is not configured.' }, { status: 500 });
    }

    const payload = await req.json().catch(() => ({}));
    const id = String(payload?.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'Post id is required.' }, { status: 400 });
    }

    const cookies = parseCookies(req);
    const existingVid = cookies[COOKIE_NAME] || '';
    const deviceVid = existingVid || crypto.randomUUID();
    const viewerKey = buildViewerKey(req, deviceVid);

    let viewsCount: number | null = null;
    let counted = false;

    const { data: rpcRows, error: rpcError } = await supabase.rpc('record_post_view', {
      p_post_id: id,
      p_viewer_key: viewerKey,
    });

    if (!rpcError && Array.isArray(rpcRows) && rpcRows[0]) {
      counted = Boolean(rpcRows[0].counted);
      viewsCount = Number(rpcRows[0].views_count ?? 0);
    } else if (!rpcError && rpcRows && typeof (rpcRows as any).views_count === 'number') {
      counted = Boolean((rpcRows as any).counted);
      viewsCount = Number((rpcRows as any).views_count);
    } else {
      // Fallback if post_views migration hasn't run yet
      const { data: current } = await supabase
        .from('news_posts')
        .select('views_count')
        .eq('id', id)
        .maybeSingle();
      const nextViews = Number(current?.views_count ?? 0) + 1;
      const { error: updErr } = await supabase
        .from('news_posts')
        .update({ views_count: nextViews })
        .eq('id', id);
      viewsCount = updErr ? Number(current?.views_count ?? 0) : nextViews;
      counted = !updErr;
    }

    const res = NextResponse.json({ ok: true, id, counted, viewsCount });
    if (!existingVid) {
      res.cookies.set(COOKIE_NAME, deviceVid, {
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to record view.' }, { status: 500 });
  }
}
