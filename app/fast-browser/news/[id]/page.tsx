import SiteFooter from '@/components/SiteFooter';
import NewsArticleActions from '@/components/NewsArticleActions';
import PostViewCounter from '@/components/PostViewCounter';
import NewsMediaGallery from '@/components/NewsMediaGallery';
import NewsComments from '@/components/NewsComments';
export const instant = false;
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';


const SITE_URL = 'https://www.ababrowser.com';
const FALLBACK_IMAGE = `${SITE_URL}/og-default.png`; // replace with a real square image in /public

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

  let title = sp?.t ? decodeURIComponent(sp.t) : 'ABA Browser News';
  let excerpt = '';
  let imageUrl: string | null = null;

  const supabase = getSupabaseServer();
  if (!supabase) {
    excerpt = `dbg:no_client:srk=${process.env.SUPABASE_SERVICE_ROLE_KEY ? 1 : 0},url=${process.env.NEXT_PUBLIC_SUPABASE_URL ? 1 : 0}`;
  }
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('news_posts')
        .select('id, title, content, image_url, gallery_urls, video_url, author_name, status, views_count')
        viewsCount = Number((data as any)?.views_count ?? 0);
        .eq('id', id)
        .maybeSingle();

      if (!data) {
        const hasSrk = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
        const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
        excerpt = `dbg:srk=${hasSrk ? 1 : 0},url=${hasUrl ? 1 : 0},err=${error?.message || 'null'}`;
      }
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
      images: [
        {
          url: imageUrl || FALLBACK_IMAGE,
          ...(imageUrl && imageMime ? { type: imageMime } : { type: 'image/png' }),
          width: imageUrl ? 600 : 512,
          height: imageUrl ? 600 : 512,
          alt: title,
        },
      ],
    },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [
          {
            url: imageUrl || FALLBACK_IMAGE,
            alt: title,
          },
        ],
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
  let videoUrl = '';
  let galleryUrls: string[] = [];

    let viewsCount = 0;
  try {
    const { supabase } = await import('@/lib/supabase');
    const { data } = await supabase
      .from('news_posts')
      .select('id, title, content, image_url, gallery_urls, video_url, author_name, status, views_count')
      .eq('id', id)
      .maybeSingle();

    if (data) {
        viewsCount = Number((data as any)?.views_count ?? 0);
      if (data.title) title = String(data.title).trim();
      if (data.author_name) author = `@${String(data.author_name).replace(/^@/, '')}`;
      summary = String(data.content || '').trim();
      const pageGalleryFirst = Array.isArray(data.gallery_urls) && data.gallery_urls.length > 0
        ? String(data.gallery_urls[0] || '').trim()
        : '';
      const pageImg = (typeof data.image_url === 'string' && data.image_url.trim()) || pageGalleryFirst;
      if (pageImg) imageUrl = toAbsoluteUrl(pageImg);
      if (typeof data.video_url === 'string' && data.video_url.trim()) videoUrl = toAbsoluteUrl(data.video_url.trim());
      if (Array.isArray(data.gallery_urls)) galleryUrls = data.gallery_urls.map((u: any) => toAbsoluteUrl(String(u || '').trim())).filter(Boolean);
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
        <NewsMediaGallery
          title={title}
          videoUrl={videoUrl || null}
          imageUrl={imageUrl || null}
          galleryUrls={galleryUrls}
        />
        {summary && (
          <p className="text-sm leading-relaxed text-slate-200 whitespace-pre-line">{summary}</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
            <NewsArticleActions postId={String(id)} title={title} />
            <PostViewCounter
              postId={String(id)}
              initialViews={viewsCount}
              incrementOnMount
              className="rounded-full border border-[#2b3b24] bg-[#0e170b] px-2.5 py-1 text-[#dce8cb]"
            />
          </div>
        <NewsComments postId={String(id)} />
      </article>
          <SiteFooter />
      </main>
  );
}
