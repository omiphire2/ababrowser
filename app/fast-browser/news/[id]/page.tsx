import { connection } from 'next/server';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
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


export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ by?: string; t?: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  await connection();
  const sp = await searchParams;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  let title = sp?.t ? decodeURIComponent(sp.t) : 'ABA Browser News';
  let excerpt = '';
  let imageUrl: string | null = null;

  if (supabaseUrl && supabaseKey) {
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      const { data } = await supabase
        .from('news_posts')
        .select('id, title, content, image_url, gallery_urls, author_name, status')
        .eq('id', id)
        .maybeSingle();

      if (data) {
        if (data.title) title = data.title;
        const rawExcerpt =
          typeof data.content === 'string'
            ? data.content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180)
            : '';
        excerpt = rawExcerpt;

        const galleryFirst = Array.isArray(data.gallery_urls) && data.gallery_urls.length > 0
          ? String(data.gallery_urls[0] || '').trim()
          : '';
        const rawImg = (typeof data.image_url === 'string' && data.image_url.trim()) || galleryFirst;
        if (rawImg) {
          imageUrl = rawImg.startsWith('http')
            ? rawImg
            : `https://www.ababrowser.com${rawImg.startsWith('/') ? '' : '/'}${rawImg}`;
        }
      }
    } catch {
      // Keep title/query fallback if lookup fails
    }
  }

  const description =
    excerpt ||
    (sp?.by ? `Shared by @${sp.by} on ABA Browser` : title);

  const canonicalUrl = `https://www.ababrowser.com/fast-browser/news/${id}`;

      const imageMime = imageUrl
    ? imageUrl.toLowerCase().includes('.png')
      ? 'image/png'
      : imageUrl.toLowerCase().includes('.webp')
        ? 'image/webp'
        : 'image/jpeg'
    : undefined;

  return {
    metadataBase: new URL('https://www.ababrowser.com'),
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'ABA Browser',
      locale: 'en_US',
      type: 'article',
      ...(imageUrl
        ? {
            images: [
              {
                url: imageUrl,
                type: imageMime,
                width: 600,
                height: 600,
                alt: title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: imageUrl ? 'summary_large_image' : 'summary',
      title,
      description,
      ...(imageUrl
        ? {
            images: [
              {
                url: imageUrl,
                alt: title,
              },
            ],
          }
        : {}),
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
      .select('id, title, content, image_url, gallery_urls, author_name, status')
      .eq('id', id)
      .maybeSingle();

    if (data) {
      if (data.title) title = String(data.title).trim();
      if (data.author_name) author = `@${String(data.author_name).replace(/^@/, '')}`;
      summary = String(data.content || '').trim();
      const pageGalleryFirst = Array.isArray(data.gallery_urls) && data.gallery_urls.length > 0
        ? String(data.gallery_urls[0] || '').trim()
        : '';
      const pageImg = (typeof data.image_url === 'string' && data.image_url.trim()) || pageGalleryFirst;
      if (pageImg) imageUrl = toAbsoluteUrl(pageImg);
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
