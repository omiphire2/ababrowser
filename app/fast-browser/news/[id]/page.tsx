import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';

export const instant = false;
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


export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let title = 'ABA Browser News';
  let author = '';
  let summary = '';
  let imageUrl = '';

  try {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase
      .from('news_posts')
      .select('title, summary, content, author_username, image_url')
      .eq('id', id)
      .maybeSingle();

    if (data) {
      if (data.title) title = String(data.title).trim();
      if (data.author_username) author = `@${String(data.author_username).replace(/^@/, '')}`;
      summary = String(data.content || data.summary || '').trim();
      if (data.image_url) imageUrl = toAbsoluteUrl(String(data.image_url));
    }
  } catch {
    // Fallback render if lookup fails
  }

  return (
    <main className="min-h-screen bg-[#070b14] text-white p-6">
      <article className="max-w-2xl mx-auto space-y-4">
        <a href="/fast-browser" className="text-sm text-[#9cb575] hover:underline">
          ← Back to Feed
        </a>
        <h1 className="text-2xl font-bold leading-snug">{title}</h1>
        {author && <p className="text-xs text-slate-400">{author}</p>}
        {imageUrl && (
          <img
            src={imageUrl}
            alt={title}
            className="w-full rounded-2xl border border-white/10 object-contain max-h-[480px] bg-slate-950"
          />
        )}
        {summary && (
          <p className="text-sm leading-relaxed text-slate-200 whitespace-pre-line">{summary}</p>
        )}
      </article>
    </main>
  );
}
