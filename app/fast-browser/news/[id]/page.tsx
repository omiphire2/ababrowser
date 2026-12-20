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


function PostEngagementSection({ postId }: { postId: string }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [profileMeta, setProfileMeta] = useState<{ name: string; username: string }>({ name: 'User', username: '' });
  const [reactions, setReactions] = useState<Array<{ reaction: string; user_id: string }>>([]);
  const [comments, setComments] = useState<Array<any>>([]);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [copiedCommentId, setCopiedCommentId] = useState<string | null>(null);

  const reactionOptions = [
    { key: 'like', label: 'Like', emoji: '👍' },
    { key: 'fire', label: 'Fire', emoji: '🔥' },
    { key: 'clap', label: 'Clap', emoji: '👏' },
  ];

  async function loadEngagement() {
    if (!postId) return;
    const { data: authData } = await supabase.auth.getUser();
    const uid = authData?.user?.id || null;
    setUserId(uid);

    if (uid) {
      const { data: prof } = await supabase
        .from('profiles')
        .select('full_name, username')
        .eq('id', uid)
        .maybeSingle();
      if (prof) {
        setProfileMeta({
          name: prof.full_name || prof.username || 'User',
          username: prof.username || '',
        });
      }
    }

    const [{ data: rx }, { data: cm }] = await Promise.all([
      supabase.from('news_post_reactions').select('reaction, user_id').eq('post_id', postId),
      supabase
        .from('news_post_comments')
        .select('*')
        .eq('post_id', postId)
        .order('created_at', { ascending: false })
        .limit(100),
    ]);
    setReactions(Array.isArray(rx) ? rx : []);
    setComments(Array.isArray(cm) ? cm : []);
  }

  useEffect(() => {
    loadEngagement();
  }, [postId]);

  async function toggleReaction(key: string) {
    setStatusMsg(null);
    if (!userId) {
      setStatusMsg('Sign in to react to posts.');
      return;
    }
    const existing = reactions.find((r) => r.user_id === userId && r.reaction === key);
    if (existing) {
      await supabase
        .from('news_post_reactions')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userId)
        .eq('reaction', key);
    } else {
      await supabase
        .from('news_post_reactions')
        .insert({ post_id: postId, user_id: userId, reaction: key });
    }
    await loadEngagement();
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    const trimmed = commentText.trim();
    if (!trimmed) return;
    if (!userId) {
      setStatusMsg('Sign in to post a comment.');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.from('news_post_comments').insert({
        post_id: postId,
        user_id: userId,
        author_name: profileMeta.name,
        author_username: profileMeta.username,
        body: trimmed,
      });
      if (error) {
        setStatusMsg(error.message);
      } else {
        setCommentText('');
        await loadEngagement();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveEdit(commentId: string) {
    const trimmed = editingText.trim();
    if (!trimmed || !userId) return;
    setStatusMsg(null);
    const { error } = await supabase
      .from('news_post_comments')
      .update({ body: trimmed })
      .eq('id', commentId)
      .eq('user_id', userId);
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    setEditingCommentId(null);
    setEditingText('');
    await loadEngagement();
  }

  async function handleDeleteComment(commentId: string) {
    if (!userId) return;
    setStatusMsg(null);
    const { error } = await supabase
      .from('news_post_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', userId);
    if (error) {
      setStatusMsg(error.message);
      return;
    }
    await loadEngagement();
  }

  async function handleShareComment(comment: any) {
    const url = `${window.location.origin}/fast-browser/news/${encodeURIComponent(postId)}#comment-${comment.id}`;
    const shareText = `${comment.author_name || 'User'}: "${comment.body}"`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Comment on ABA Browser', text: shareText, url });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText}
${url}`);
      setCopiedCommentId(comment.id);
      setTimeout(() => setCopiedCommentId((prev) => (prev === comment.id ? null : prev)), 2000);
    } catch {
      setStatusMsg(`Share link: ${url}`);
    }
  }

  return (
    <section className="mt-6 space-y-5 rounded-3xl border border-white/10 bg-slate-900/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        {reactionOptions.map((opt) => {
          const count = reactions.filter((r) => r.reaction === opt.key).length;
          const active = Boolean(userId && reactions.some((r) => r.user_id === userId && r.reaction === opt.key));
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => toggleReaction(opt.key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-[#9cb575] bg-[#9cb575]/20 text-[#d8ebb8]'
                  : 'border-white/15 bg-slate-950/70 text-slate-200 hover:border-white/30'
              }`}
            >
              <span>{opt.emoji}</span>
              <span>{opt.label}</span>
              <span className="text-[11px] opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {statusMsg && <p className="text-xs text-amber-300">{statusMsg}</p>}

      <div className="space-y-3 border-t border-white/10 pt-4">
        <h2 className="text-sm font-bold text-white">Comments ({comments.length})</h2>
        <form onSubmit={handleAddComment} className="flex gap-2">
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Write a comment..."
            className="flex-1 rounded-xl border border-white/15 bg-slate-950/80 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#9cb575] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || !commentText.trim()}
            className="rounded-xl bg-[#9cb575] px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
          >
            {submitting ? 'Posting...' : 'Post'}
          </button>
        </form>

        {comments.length === 0 ? (
          <p className="text-xs text-slate-400">No comments yet. Be the first to reply.</p>
        ) : (
          <div className="space-y-2.5">
            {comments.map((c) => {
              const isOwnComment = Boolean(userId && c.user_id === userId);
              const isEditing = editingCommentId === c.id;
              return (
                <div
                  key={c.id}
                  id={`comment-${c.id}`}
                  className="rounded-2xl border border-white/10 bg-slate-950/50 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-slate-200">
                      {c.author_name || 'User'}
                      {c.author_username ? ` (@${c.author_username})` : ''}
                    </span>
                    <span>{c.created_at ? new Date(c.created_at).toLocaleString() : ''}</span>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        rows={2}
                        className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white focus:border-[#9cb575] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(c.id)}
                          className="rounded-lg bg-[#9cb575] px-3 py-1 text-[11px] font-bold text-slate-950"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommentId(null);
                            setEditingText('');
                          }}
                          className="rounded-lg border border-white/15 px-3 py-1 text-[11px] text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-200 whitespace-pre-line">{c.body}</p>
                  )}

                  <div className="flex items-center gap-3 pt-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleShareComment(c)}
                      className="text-[#9cb575] hover:underline"
                    >
                      {copiedCommentId === c.id ? 'Copied!' : 'Share'}
                    </button>
                    {isOwnComment && !isEditing && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommentId(c.id);
                            setEditingText(c.body || '');
                          }}
                          className="text-blue-300 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteComment(c.id)}
                          className="text-rose-400 hover:underline"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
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
            <div className="w-full rounded-3xl overflow-hidden bg-slate-950 border border-white/10 flex items-center justify-center">
              <img
                src={activeImg || allImages[0]}
                alt={post.title}
                className="w-auto max-w-full max-h-[70vh] object-contain"
              />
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
          <PostEngagementSection postId={String(post.id)} />
</article>
    </main>
  );
}
