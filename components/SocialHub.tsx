'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Heart, MessageCircle, Repeat2, Share2, Send } from 'lucide-react';

type PostRow = {
  id: string;
  author_id: string;
  author_email: string | null;
  content: string;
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

type DmRow = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
};

export default function SocialHub() {
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [likes, setLikes] = useState<{ post_id: string; user_id: string }[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [newPost, setNewPost] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const [peerId, setPeerId] = useState('');
  const [messages, setMessages] = useState<DmRow[]>([]);
  const [dmText, setDmText] = useState('');

  const loadSocial = async () => {
    const [{ data: u }, { data: p }, { data: l }, { data: c }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('posts').select('*').order('created_at', { ascending: false }).limit(50),
      supabase.from('post_likes').select('post_id,user_id'),
      supabase.from('post_comments').select('*').order('created_at', { ascending: true }).limit(200),
    ]);
    setUser(u?.user ?? null);
    setPosts(p ?? []);
    setLikes(l ?? []);
    setComments(c ?? []);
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
      .channel('social-hub-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, loadSocial)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, loadSocial)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comments' }, loadSocial)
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
    for (const row of likes) map[row.post_id] = (map[row.post_id] || 0) + 1;
    return map;
  }, [likes]);

  const likedByMe = useMemo(() => {
    if (!user?.id) return new Set<string>();
    return new Set(likes.filter((r) => r.user_id === user.id).map((r) => r.post_id));
  }, [likes, user?.id]);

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

  const toggleLike = async (postId: string) => {
    if (!(await requireAuth())) return;
    if (likedByMe.has(postId)) {
      await supabase.from('post_likes').delete().eq('post_id', postId).eq('user_id', user.id);
    } else {
      await supabase.from('post_likes').insert({ post_id: postId, user_id: user.id });
    }
    loadSocial();
  };

  const repost = async (post: PostRow) => {
    if (!(await requireAuth())) return;
    const { error } = await supabase.from('posts').insert({
      author_id: user.id,
      author_email: user.email,
      content: post.content,
      repost_of_id: post.id,
    });
    setToast(error ? error.message : 'Reposted to your feed.');
    loadSocial();
  };

  const sharePost = async (postId: string) => {
    const url = `${window.location.origin}/community#post-${postId}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {}
    await supabase.rpc('increment_post_shares', { target_post_id: postId });
    setToast('Post link copied & share recorded.');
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
    setOpenComments((prev) => ({ ...prev, [postId]: true }));
    loadSocial();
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

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold">ABA Community &amp; Messages</h1>
          <p className="text-xs text-slate-400">
            {user ? `Signed in as ${user.email} (ID: ${user.id})` : 'Sign in with Google to post, react, and message.'}
          </p>
        </div>
        {!user && (
          <button
            onClick={() =>
              supabase.auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo: `${window.location.origin}/community` },
              })
            }
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold"
          >
            Sign in with Google
          </button>
        )}
      </div>

      {toast && (
        <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-sm text-blue-200">
          {toast}
        </div>
      )}

      <form onSubmit={createPost} className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3">
        <textarea
          value={newPost}
          onChange={(e) => setNewPost(e.target.value)}
          placeholder="Share an update with ABA Browser users..."
          rows={3}
          className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm outline-none focus:border-blue-500"
        />
        <div className="flex justify-end">
          <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold">
            Post
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {posts.map((post) => {
          const postComments = comments.filter((c) => c.post_id === post.id);
          const isOpen = openComments[post.id] ?? true;
          return (
            <article
              key={post.id}
              id={`post-${post.id}`}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-medium text-slate-200">{post.author_email || post.author_id}</span>
                <span>{post.repost_of_id ? 'Reposted' : new Date(post.created_at).toLocaleString()}</span>
              </div>
              <p className="text-sm whitespace-pre-wrap">{post.content}</p>

              <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-slate-800 text-xs text-slate-300">
                <button onClick={() => toggleLike(post.id)} className="flex items-center gap-1.5 hover:text-rose-400">
                  <Heart className={`w-4 h-4 ${likedByMe.has(post.id) ? 'fill-rose-500 text-rose-500' : ''}`} />
                  {likeCounts[post.id] || 0}
                </button>
                <button
                  type="button"
                  onClick={() => setOpenComments((prev) => ({ ...prev, [post.id]: !(prev[post.id] ?? true) }))}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-slate-800 text-blue-300"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Comments ({postComments.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => repost(post)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/80 hover:bg-slate-800 text-emerald-300"
                >
                  <Repeat2 className="w-4 h-4" />
                  <span>Repost</span>
                </button>
                <button onClick={() => sharePost(post.id)} className="flex items-center gap-1.5 hover:text-amber-400">
                  <Share2 className="w-4 h-4" />
                  {post.shares_count || 0}
                </button>
              </div>

              {isOpen && (
                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  {postComments.map((c) => (
                    <div key={c.id} className="rounded-lg bg-slate-950 px-3 py-2 text-xs">
                      <span className="font-semibold text-slate-300">{c.user_email || c.user_id}: </span>
                      <span className="text-slate-200">{c.body}</span>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      value={commentDrafts[post.id] || ''}
                      onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                      placeholder="Write a comment..."
                      className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs outline-none focus:border-blue-500"
                    />
                    <button
                      onClick={() => addComment(post.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              )}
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
