import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';
import NewsDetailClient from './NewsDetailClient'; // or keep your existing client render below

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function generateMetadata(
  { params, searchParams }: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ by?: string; t?: string }>;
  }
): Promise<Metadata> {
  const { id } = await params;
  const sp = await searchParams;

  let title = sp.t ? decodeURIComponent(sp.t) : 'ABA Browser Post';
  let author = sp.by ? `@${sp.by}` : 'ABA Browser';
  let description = `Shared by ${author} on ABA Browser`;
  let imageUrl: string | undefined;

  try {
    if (supabaseUrl && supabaseAnonKey) {
      const sb = createClient(supabaseUrl, supabaseAnonKey);
      const { data } = await sb
        .from('posts') // adjust table name if your news posts live in another table
        .select('title, summary, content, image_url, author_username')
        .eq('id', id)
        .maybeSingle();

      if (data) {
        title = data.title || title;
        author = data.author_username ? `@${data.author_username}` : author;
        const rawDesc = data.summary || data.content || `Shared by ${author}`;
        description = String(rawDesc).replace(/\s+/g, ' ').slice(0, 160);
        if (data.image_url) imageUrl = data.image_url;
      }
    }
  } catch {
    // Fallback to query/default metadata
  }

  const pageTitle = `${title} — ${author}`;
  const canonicalUrl = `https://www.ababrowser.com/fast-browser/news/${id}`;

  return {
    title: pageTitle,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      siteName: 'ABA Browser',
      title: pageTitle,
      description,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
    twitter: {
      card: imageUrl ? 'summary_large_image' : 'summary',
      title: pageTitle,
      description,
      images: imageUrl ? [imageUrl] : undefined,
    },
  };
}
