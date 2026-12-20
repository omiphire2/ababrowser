import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';

const SITE_URL = 'https://www.ababrowser.com';
const FALLBACK_IMAGE = `${SITE_URL}/icon-512.png`; // replace with a real square image in /public

function getSupabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function toAbsoluteUrl(raw?: string | null): string {
  if (!raw) return FALLBACK_IMAGE;
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  return `${SITE_URL}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata(
  {
    params,
    searchParams,
  }: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ by?: string; t?: string }>;
  }
): Promise<Metadata> {
  const { id } = await params;
  const sp = await searchParams;

  let title = sp.t ? decodeURIComponent(sp.t).trim() : 'ABA Browser Post';
  let author = sp.by ? `@${sp.by.replace(/^@/, '')}` : '';
  let description = author ? `Shared by ${author} on ABA Browser` : 'Shared on ABA Browser';
  let image = FALLBACK_IMAGE;

  try {
    const sb = getSupabaseServer();
    if (sb) {
      const { data } = await sb
        .from('posts')
        .select('title, summary, content, image_url, author_username')
        .eq('id', id)
        .maybeSingle();

      if (data) {
        if (data.title) title = String(data.title).trim();
        if (data.author_username) author = `@${String(data.author_username).replace(/^@/, '')}`;
        const body = String(data.summary || data.content || '').replace(/\s+/g, ' ').trim();
        if (body) description = body.slice(0, 140);
        if (data.image_url) image = toAbsoluteUrl(String(data.image_url));
      }
    }
  } catch {
    // Keep fallback metadata so crawlers never see "Create Next App"
  }

  const canonical = `${SITE_URL}/fast-browser/news/${id}`;
  const displayTitle = author ? `${title} — ${author}` : title;

  return {
    title: displayTitle,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'article',
      url: canonical,
      siteName: 'www.ababrowser.com',
      title,
      description,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
}
