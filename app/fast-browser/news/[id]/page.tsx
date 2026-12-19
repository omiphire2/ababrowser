'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, BadgeCheck, AlertCircle, Clock, Trash2, Images, MapPin, User } from 'lucide-react';


function buildPostShareUrl(post: any, authorProfile: any) {
  if (typeof window === 'undefined' || !post?.id) return '';
  const uname = (authorProfile?.username || post.author_name || 'user')
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
  const titleSlug = (post.title || 'story')
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);
  return `${window.location.origin}/fast-browser/news/${post.id}?by=${encodeURIComponent(uname)}&t=${encodeURIComponent(titleSlug)}`;
}


function PostShareBar({ post, authorProfile }: { post: any; authorProfile?: any }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = buildPostShareUrl(post, authorProfile);
  const text = post?.title || 'Check out this news story on ABA Browser';

  async function handleNativeShare() {
    if (!shareUrl) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: text, text, url: shareUrl });
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }
    await handleCopy();
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const waHref = `https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl)}`;

  return (
    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#24321e]">
      <button
        type="button"
        onClick={handleNativeShare}
        className="px-3.5 py-2 rounded-xl bg-[#3d522b] hover:bg-[#4e6937] border border-[#9cb575]/60 text-xs font-bold text-white transition"
      >
        Share
      </button>
      <button
        type="button"
        onClick={handleCopy}
        className="px-3.5 py-2 rounded-xl bg-[#142012] hover:bg-[#20321d] border border-[#6e874c]/80 text-xs font-semibold text-[#d5e8b2] transition"
      >
        {copied ? 'Link Copied' : 'Copy Link'}
      </button>
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="px-3.5 py-2 rounded-xl bg-[#0e150c] hover:bg-[#182315] border border-[#3c4f31] text-xs font-semibold text-white transition"
      >
        WhatsApp
      </a>
      <a
        href={xHref}
        target="_blank"
        rel="noopener noreferrer"
        className="px-3.5 py-2 rounded-xl bg-[#0e150c] hover:bg-[#182315] border border-[#3c4f31] text-xs font-semibold text-white transition"
      >
        X
      </a>
    </div>
  );
}

export default function NewsDetailPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center p-6">
          <p className="text-slate-400 text-sm">Loading article...</p>
        </main>
      }
    >
      <NewsDetailContent />
    </Suspense>
  );
}

function NewsDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [post, setPost] = useState<any>(null);
  const [authorProfile, setAuthorProfile] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [activeImg, setActiveImg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [{ data: article }, { data: auth }] = await Promise.all([
        supabase.from('news_posts').select('*').eq('id', params.id).single(),
        supabase.auth.getUser(),
      ]);
      setPost(article);
      setUser(auth.user || null);

      if (article?.author_id) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('username, full_name, avatar_url')
          .eq('id', article.author_id)
          .maybeSingle();
        setAuthorProfile(prof);
      }

      const photos: string[] = [];
      if (article?.image_url) photos.push(article.image_url);
      if (Array.isArray(article?.gallery_urls)) {
        for (const u of article.gallery_urls) {
          if (u && !photos.includes(u)) photos.push(u);
        }
      }
      setActiveImg(photos[0] || null);
      setLoading(false);
    }
    if (params?.id) load();
  }, [params?.id]);

  async function handleDelete() {
    if (!post) return;
    const { error } = await supabase.from('news_posts').delete().eq('id', post.id);
    if (!error) router.push('/fast-browser');
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center p-6">
        <p className="text-slate-400 text-sm">Loading article...</p>
      </main>
    );
  }

  if (!post) {
    return (
      <main className="min-h-screen bg-[#070b14] text-white p-6">
        <div className="max-w-3xl mx-auto space-y-4">
          <Link href="/fast-browser" className="text-blue-400 text-sm inline-flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Back to Feed
          </Link>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-8 text-center">News article not found.</div>
        </div>
      </main>
    );
  }

  const allImages: string[] = [];
  if (post.image_url) allImages.push(post.image_url);
  if (Array.isArray(post.gallery_urls)) {
    for (const u of post.gallery_urls) {
      if (u && !allImages.includes(u)) allImages.push(u);
    }
  }

  const isVerified = post.status === 'approved';
  const canDelete = user && user.id === post.author_id;

  return (
    <main className="min-h-screen bg-[#070b14] text-white pb-16">
      <header className="sticky top-0 z-20 bg-[#070b14]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/fast-browser" className="text-slate-300 hover:text-white text-sm inline-flex items-center gap-2 font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Feed
          </Link>
          {canDelete && (
            <button
              onClick={handleDelete}
              className="text-red-400 hover:text-red-300 text-xs inline-flex items-center gap-1 bg-red-950/40 border border-red-800/40 px-3 py-1.5 rounded-lg"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Post
            </button>
          )}
        </div>
      </header>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            {post.author_id ? (
              <Link
                href={authorProfile?.username ? `/fast-browser/u/${authorProfile.username}` : `/fast-browser/u/id/${post.author_id}`}
                className="font-semibold text-blue-300 hover:underline inline-flex items-center gap-1"
              >
                <User className="w-3.5 h-3.5" /> {authorProfile?.full_name || post.author_name || 'User'}{authorProfile?.username ? ` (@${authorProfile.username})` : ''}
              </Link>
            ) : (
              <span className="font-semibold text-slate-200">{post.is_admin_post ? 'Admin' : post.author_name || 'Community'}</span>
            )}
            {isVerified ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                <BadgeCheck className="w-3.5 h-3.5" /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">
                <AlertCircle className="w-3.5 h-3.5" /> Unverified
              </span>
            )}
            {post.location && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-200">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" /> {post.location}
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {new Date(post.created_at).toLocaleString()}
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">{post.title}</h1>

        {post.video_url && (
          <div className="rounded-3xl overflow-hidden bg-black border border-white/10">
            <video src={post.video_url} controls playsInline className="w-full max-h-[520px] object-contain" />
          </div>
        )}

        {allImages.length > 0 && (
          <div className="space-y-3">
            <div className="relative aspect-[16/10] w-full rounded-3xl overflow-hidden bg-slate-950 border border-white/10">
              <img src={activeImg || allImages[0]} alt={post.title} className="w-full h-full object-cover" />
            </div>

            {allImages.length > 1 && (
              <div className="space-y-2">
                <div className="text-xs text-slate-400 inline-flex items-center gap-1.5">
                  <Images className="w-3.5 h-3.5 text-blue-400" />
                  {allImages.length} attached photos (tap to switch)
                </div>
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {allImages.map((imgUrl, idx) => (
                    <button
                      key={imgUrl + idx}
                      type="button"
                      onClick={() => setActiveImg(imgUrl)}
                      className={`shrink-0 w-24 h-16 rounded-xl overflow-hidden border transition ${
                        (activeImg || allImages[0]) === imgUrl
                          ? 'border-blue-500 ring-2 ring-blue-500/40'
                          : 'border-white/10 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={imgUrl} alt={`Attachment ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-5 sm:p-8">
          <p className="text-slate-200 text-base sm:text-lg leading-relaxed whitespace-pre-line">{post.content}</p>
        </div>
        <PostShareBar post={post} authorProfile={authorProfile} />
</article>
    </main>
  );
}
