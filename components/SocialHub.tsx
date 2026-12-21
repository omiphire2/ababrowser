'use client';
import LatestPostFollowButton from '@/components/LatestPostFollowButton';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Heart,
  MessageCircle,
  Repeat2,
  Share2,
  Send,
  MoreHorizontal,
  EyeOff,
  Flag,
  Quote,
} from 'lucide-react';

type PostRow = {
  id: string;
  author_id: string;
  author_email: string | null;
  content: string;
  quote_content?: string | null;
  repost_of_id: string | null;
  shares_count: number;
  created_at: string;
};

type CommentRow = {
  id: string;
  post_id: string;
  user_id: string;
  user_email: string | null;
  body: string;
  created_at: string;
};

type CommentLikeRow = { comment_id: string; user_id: string };
type DmRow = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string };

export default function SocialHub() {
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [likes, setLikes] = useState<{ post_id: string; user_id: string }[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [commentLikes, setCommentLikes] = useState<CommentLikeRow[]>([]);
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

  const [newPost, setNewPost] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [repostMenuPostId, setRepostMenuPostId] = useState<string | null>(null);
  const [moreMenuPostId, setMoreMenuPostId] = useState<string | null>(null);
  const [quoteTarget, setQuoteTarget] = useState<PostRow | null>(null);
  const [quoteText, setQuoteText] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const [peerId, setPeerId] = useState('');
  const [messages, setMessages] = useState<DmRow[]>([]);
  const [dmText, setDmText] = useState('');

  const postMap = useMemo(() => {
    const m: Record<string, PostRow> = {};
    for (const p of posts) m[p.id] = p;
    return m;
  }, [posts]);

  const loadSocial = async () => {
    const [{ data: u }, { data: p }, { data: l }, { data: c }, { data: cl }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('post_likes').select('post_id,user_id'),
      supabase.from('post_comments').select('*').order('created_at', { ascending: true }).limit(300),
      supabase.from('post_comment_likes').select('comment_id,user_id'),
    ]);
    const currentUser = u?.user ?? null;
    setUser(currentUser);
    setPosts(p ?? []);
    setLikes(l ?? []);
    setComments(c ?? []);
    setCommentLikes(cl ?? []);

    if (currentUser?.id) {
      const { data: h } = await supabase.from('hidden_posts').select('post_id').eq('user_id', currentUser.id);
      setHiddenIds(new Set((h ?? []).map((row: any) => row.post_id)));
    } else {
      setHiddenIds(new Set());
    }
  };

  const loadMessages = async (uid: string, targetPeer: string) => {
    if (!uid || !targetPeer.trim()) return;
    const { data } = await supabase
      .from('direct_messages')
      .select('*')
      .or(
        `and(sender_id.eq.${uid},recipient_id.eq.${targetPeer.trim()}),and(sender_id.eq.${targetPeer.trim()},recipient_id.eq.${uid})`
      )
      .order('created_at', { ascending: true })
      .limit(100);
    setMessages(data ?? []);
  };

  useEffect(() => {
    loadSocial();
    const channel = supabase
      .channel('x-social-hub')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, loadSocial)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, loadSocial)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comments' }, loadSocial)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comment_likes' }, loadSocial)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!user?.id || !peerId.trim()) return;
    loadMessages(user.id, peerId);
    const dmChannel = supabase
      .channel(`dm-${user.id}-${peerId.trim()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages' }, () => {
        loadMessages(user.id, peerId);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(dmChannel);
    };
  }, [user?.id, peerId]);

  const likeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of likes) map[r.post_id] = (map[r.post_id] || 0) + 1;
    return map;
  }, [likes]);

  const likedPostsByMe = useMemo(() => {
    if (!user?.id) return new Set<string>();
    return new Set(likes.filter((r) => r.user_id === user.id).map((r) => r.post_id));
  }, [likes, user?.id]);

  const commentLikeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of commentLikes) map[r.comment_id] = (map[r.comment_id] || 0) + 1;
    return map;
  }, [commentLikes]);

  const likedCommentsByMe = useMemo(() => {
    if (!user?.id) return new Set<string>();
    return new Set(commentLikes.filter((r) => r.user_id === user.id).map((r) => r.comment_id));
  }, [commentLikes, user?.id]);

  const requireAuth = async () => {
    if (user) return true;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/community` },
    });
    return false;
  };

  const createPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await requireAuth())) return;
    if (!newPost.trim()) return;
    const { error } = await supabase.from('posts').insert({
      author_id: user.id,
      author_email: user.email,
      content: newPost.trim(),
    });
    if (error) return setToast(error.message);
    setNewPost('');
    loadSocial();
  };

  const togglePostLike = async (postId: string) => {
    if (!(await requireAuth())) return;
    if (likedPostsByMe.has(postId)) {
      await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', user.id);
    } else {
      await supabase.from('post_likes').insert({ post_id: postId, user_id: user.id });
    }
    loadSocial();
  };

  const repostPlain = async (post: PostRow) => {
    setRepostMenuPostId(null);
    if (!(await requireAuth())) return;
    const { error } = await supabase.from('posts').insert({
      author_id: user.id,
      author_email: user.email,
      content: post.content,
      repost_of_id: post.id,
    });
    setToast(error ? error.message : 'Reposted.');
    loadSocial();
  };

  const submitQuotePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteTarget) return;
    if (!(await requireAuth())) return;
    const { error } = await supabase.from('posts').insert({
      author_id: user.id,
      author_email: user.email,
      content: quoteTarget.content,
      quote_content: quoteText.trim() || null,
      repost_of_id: quoteTarget.id,
    });
    if (error) return setToast(error.message);
    setQuoteTarget(null);
    setQuoteText('');
    setToast('Quote post published.');
    loadSocial();
  };

  const sharePost = async (postId: string) => {
    const url = `${window.location.origin}/community#post-${postId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {}
    await supabase.rpc('increment_post_shares', { target_post_id: postId });
    setToast('Link copied & share counted.');
    loadSocial();
  };

  const addComment = async (postId: string) => {
    if (!(await requireAuth())) return;
    const body = (commentDrafts[postId] || '').trim();
    if (!body) return;
    const { error } = await supabase.from('post_comments').insert({
      post_id: postId,
      user_id: user.id,
      user_email: user.email,
      body,
    });
    if (error) return setToast(error.message);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    loadSocial();
  };

  const toggleCommentLike = async (commentId: string) => {
    if (!(await requireAuth())) return;
    if (likedCommentsByMe.has(commentId)) {
      await supabase.from('post_comment_likes').delete().eq('comment_id', commentId).eq('user_id', user.id);
    } else {
      await supabase.from('post_comment_likes').insert({ comment_id: commentId, user_id: user.id });
    }
    loadSocial();
  };

  const hidePost = async (postId: string) => {
    setMoreMenuPostId(null);
    setHiddenIds((prev) => new Set(prev).add(postId));
    if (user?.id) {
      await supabase.from('hidden_posts').upsert({ user_id: user.id, post_id: postId });
    }
    setToast('Post hidden from your feed.');
  };

  const reportPost = async (postId: string) => {
    setMoreMenuPostId(null);
    if (!(await requireAuth())) return;
    const { error } = await supabase.from('post_reports').insert({
      post_id: postId,
      reporter_id: user.id,
      reason: 'user_reported',
    });
    setToast(error ? error.message : 'Post reported for review.');
  };

  const sendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await requireAuth())) return;
    if (!peerId.trim() || !dmText.trim()) return;
    const { error } = await supabase.from('direct_messages').insert({
      sender_id: user.id,
      recipient_id: peerId.trim(),
      body: dmText.trim(),
    });
    if (error) return setToast(error.message);
    setDmText('');
    loadMessages(user.id, peerId);
  };

  const visiblePosts = posts.filter((p) => !hiddenIds.has(p.id));

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold">ABA Community</h1>
          <p className="text-xs text-slate-400">
            {user ? `${user.email} · ID: ${user.id}` : 'Sign in with Google to post, reply, repost, quote, or DM.'}
          </p>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() =>
              supabase.auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo: `${window.location.origin}/community` },
              })
            }
            className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-sm font-semibold"
          >
            Sign in with Google
          </button>
        )}
      </div>

      {toast && (
        <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2 text-sm text-blue-200">
          {toast}
        </div>
      )}

      <form onSubmit={createPost} className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
        <textarea
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
          placeholder="What is happening?!"
          rows={3}
          className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm outline-none focus:border-blue-500"
        />
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-500 text-sm font-semibold">
            Post
          </button>
        </div>
      </form>

      {quoteTarget && (
        <form onSubmit={submitQuotePost} className="rounded-2xl border border-emerald-500/40 bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-emerald-300">
            <span className="flex items-center gap-1.5 font-semibold"><Quote className="w-4 h-4" /> Quote Post</span>
            <button type="button" onClick={() => setQuoteTarget(null)} className="text-slate-400 hover:text-white">Cancel</button>
          </div>
          <textarea
            value={quoteText}
            onChange={(e) => setQuoteText(e.target.value)}
            placeholder="Add your commentary..."
            rows={2}
            className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm outline-none focus:border-emerald-500"
          />
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-300">
            <div className="text-slate-400 mb-1">{quoteTarget.author_email || quoteTarget.author_id}</div>
            {quoteTarget.content}
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold">
              Publish Quote
            </button>
          </div>
        </form>
      )}

      <div className="space-y-4">
        {visiblePosts.map((post) => {
          const postComments = comments.filter((c) => c.post_id === post.id);
          const quotedSource = post.repost_of_id ? postMap[post.repost_of_id] : null;
          return (
            <article key={post.id} id={`post-${post.id}`} className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <div>
                  <span className="font-semibold text-slate-100">{post.author_email || post.author_id}</span>
                  <LatestPostFollowButton creatorId={post.author_id} creatorName={post.author_email || 'this creator'} />
                  {post.repost_of_id && (
                    <span className="ml-2 text-emerald-400">{post.quote_content ? 'Quoted' : 'Reposted'}</span>
                  )}
                </div>
                <div className="relative flex items-center gap-2">
                  <span>{new Date(post.created_at).toLocaleString()}</span>
                  <button
                    type="button"
                    onClick={() => setMoreMenuPostId(moreMenuPostId === post.id ? null : post.id)}
                    className="p-1 rounded-full hover:bg-slate-800"
                    aria-label="Post options"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  {moreMenuPostId === post.id && (
                    <div className="absolute right-0 top-7 z-20 w-40 rounded-xl border border-slate-700 bg-slate-950 py-1 shadow-xl text-xs">
                      <button
                        type="button"
                        onClick={() => hidePost(post.id)}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-800 text-slate-200"
                      >
                        <EyeOff className="w-3.5 h-3.5" /> Hide post
                      </button>
                      <button
                        type="button"
                        onClick={() => reportPost(post.id)}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-800 text-rose-300"
                      >
                        <Flag className="w-3.5 h-3.5" /> Report post
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {post.quote_content ? (
                <div className="space-y-2">
                  <p className="text-sm whitespace-pre-wrap">{post.quote_content}</p>
                  <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-slate-300">
                    <div className="text-slate-400 mb-1">{quotedSource?.author_email || post.author_email}</div>
                    {post.content}
                  </div>
                </div>
              ) : (
                <p className="text-sm whitespace-pre-wrap">{post.content}</p>
              )}

              <div className="relative flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => togglePostLike(post.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/70 hover:bg-slate-800 text-rose-300"
                >
                  <Heart className={`w-3.5 h-3.5 ${likedPostsByMe.has(post.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span>{likedPostsByMe.has(post.id) ? 'Liked' : 'Like'} ({likeCounts[post.id] || 0})</span>
                </button>

                <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/70 text-blue-300">
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Replies ({postComments.length})</span>
                </span>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setRepostMenuPostId(repostMenuPostId === post.id ? null : post.id)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/70 hover:bg-slate-800 text-emerald-300"
                  >
                    <Repeat2 className="w-3.5 h-3.5" />
                    <span>Repost / Quote</span>
                  </button>
                  {repostMenuPostId === post.id && (
                    <div className="absolute left-0 top-9 z-20 w-40 rounded-xl border border-slate-700 bg-slate-950 py-1 shadow-xl">
                      <button
                        type="button"
                        onClick={() => repostPlain(post)}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-800 text-emerald-300"
                      >
                        <Repeat2 className="w-3.5 h-3.5" /> Repost
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRepostMenuPostId(null);
                          setQuoteTarget(post);
                        }}
                        className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-800 text-slate-200"
                      >
                        <Quote className="w-3.5 h-3.5" /> Quote post
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => sharePost(post.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/70 hover:bg-slate-800 text-amber-300"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share ({post.shares_count || 0})</span>
                </button>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-800/80">
                {postComments.map((c) => {
                  const isLiked = likedCommentsByMe.has(c.id);
                  return (
                    <div key={c.id} className="rounded-xl bg-slate-950 border border-slate-800/70 px-3 py-2 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-slate-400">
                        <span className="font-semibold text-slate-200">{c.user_email || c.user_id}</span>
                        <span>{new Date(c.created_at).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-100">{c.body}</p>
                      <button
                        type="button"
                        onClick={() => toggleCommentLike(c.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200"
                      >
                        <Heart className={`w-3 h-3 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                        <span>{isLiked ? 'Unlike' : 'Like'} ({commentLikeCounts[c.id] || 0})</span>
                      </button>
                    </div>
                  );
                })}

                <div className="flex gap-2">
                  <input
                    value={commentDrafts[post.id] || ''}
                    onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                    placeholder="Post your reply..."
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => addComment(post.id)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold"
                  >
                    Reply
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
        <h2 className="text-lg font-semibold">Direct Messages</h2>
        <input
          value={peerId}
          onChange={(e) => setPeerId(e.target.value)}
          placeholder="Recipient User UUID"
          className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
        />
        <div className="max-h-60 overflow-y-auto space-y-2 rounded-xl bg-slate-950 p-3 border border-slate-800">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[80%] rounded-xl px-3 py-2 text-xs ${
                m.sender_id === user?.id ? 'ml-auto bg-blue-600 text-white' : 'bg-slate-800 text-slate-100'
              }`}
            >
              {m.body}
            </div>
          ))}
          {messages.length === 0 && <p className="text-xs text-slate-500">No messages in this thread yet.</p>}
        </div>
        <form onSubmit={sendDm} className="flex gap-2">
          <input
            value={dmText}
            onChange={(e) => setDmText(e.target.value)}
            placeholder="Type a direct message..."
            className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </section>
    </div>
  );
}
