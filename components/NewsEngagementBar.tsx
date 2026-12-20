'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Heart, MessageCircle, EyeOff, Flag, MoreHorizontal } from 'lucide-react';

type CommentRow = {
  id: string;
  news_id: string;
  user_id: string;
  user_email: string | null;
  body: string;
  created_at: string;
};

export default function NewsEngagementBar({ newsId }: { newsId: string }) {
  const [user, setUser] = useState<any>(null);
  const [likes, setLikes] = useState<{ user_id: string }[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [commentLikes, setCommentLikes] = useState<{ comment_id: string; user_id: string }[]>([]);
  const [hidden, setHidden] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadAll = async () => {
    const [{ data: u }, { data: l }, { data: c }, { data: cl }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('news_likes').select('user_id').eq('news_id', newsId),
      supabase.from('news_comments').select('*').eq('news_id', newsId).order('created_at', { ascending: true }),
      supabase.from('news_comment_likes').select('comment_id,user_id'),
    ]);

    const currentUser = u?.user ?? null;
    setUser(currentUser);
    setLikes(l ?? []);
    setComments(c ?? []);

    const commentIds = new Set((c ?? []).map((row: CommentRow) => row.id));
    setCommentLikes((cl ?? []).filter((row: any) => commentIds.has(row.comment_id)));

    if (currentUser?.id) {
      const { data: h } = await supabase
        .from('hidden_news')
        .select('news_id')
        .eq('user_id', currentUser.id)
        .eq('news_id', newsId)
        .maybeSingle();
      setHidden(!!h);
    }
  };

  useEffect(() => {
    loadAll();
    const channel = supabase
      .channel(`news-engage-${newsId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'news_likes', filter: `news_id=eq.${newsId}` }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'news_comments', filter: `news_id=eq.${newsId}` }, loadAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'news_comment_likes' }, loadAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [newsId]);

  const likedByMe = useMemo(() => !!user?.id && likes.some((r) => r.user_id === user.id), [likes, user?.id]);

  const commentLikeCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of commentLikes) map[r.comment_id] = (map[r.comment_id] || 0) + 1;
    return map;
  }, [commentLikes]);

  const likedCommentsByMe = useMemo(() => {
    if (!user?.id) return new Set<string>();
    return new Set(commentLikes.filter((r) => r.user_id === user.id).map((r) => r.comment_id));
  }, [commentLikes, user?.id]);

  const requireGoogleAuth = async () => {
    if (user) return true;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.href },
    });
    return false;
  };

  const toggleNewsLike = async () => {
    if (!(await requireGoogleAuth())) return;
    if (likedByMe) {
      await supabase.from('news_likes').delete().eq('news_id', newsId).eq('user_id', user.id);
    } else {
      await supabase.from('news_likes').insert({ news_id: newsId, user_id: user.id });
    }
    loadAll();
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await requireGoogleAuth())) return;
    const body = replyText.trim();
    if (!body) return;
    const { error } = await supabase.from('news_comments').insert({
      news_id: newsId,
      user_id: user.id,
      user_email: user.email,
      body,
    });
    if (error) return setStatusMsg(error.message);
    setReplyText('');
    loadAll();
  };

  const toggleCommentLike = async (commentId: string) => {
    if (!(await requireGoogleAuth())) return;
    if (likedCommentsByMe.has(commentId)) {
      await supabase.from('news_comment_likes').delete().eq('comment_id', commentId).eq('user_id', user.id);
    } else {
      await supabase.from('news_comment_likes').insert({ comment_id: commentId, user_id: user.id });
    }
    loadAll();
  };

  const hideNews = async () => {
    setMenuOpen(false);
    setHidden(true);
    if (user?.id) {
      await supabase.from('hidden_news').upsert({ user_id: user.id, news_id: newsId });
    }
  };

  const reportNews = async () => {
    setMenuOpen(false);
    if (!(await requireGoogleAuth())) return;
    const { error } = await supabase.from('news_reports').insert({
      news_id: newsId,
      reporter_id: user.id,
      reason: 'user_reported',
    });
    setStatusMsg(error ? error.message : 'News item reported for review.');
  };

  if (hidden) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-3 flex items-center justify-between text-xs text-slate-400">
        <span>News hidden from your view.</span>
        <button
          type="button"
          onClick={async () => {
            setHidden(false);
            if (user?.id) {
              await supabase.from('hidden_news').delete().eq('user_id', user.id).eq('news_id', newsId);
            }
          }}
          className="text-blue-400 hover:underline"
        >
          Undo
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-3 text-white">
      {statusMsg && (
        <div className="rounded-lg border border-blue-500/40 bg-blue-500/10 px-3 py-1.5 text-xs text-blue-200">
          {statusMsg}
        </div>
      )}

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={toggleNewsLike}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-rose-300"
          >
            <Heart className={`w-3.5 h-3.5 ${likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{likedByMe ? 'Unlike' : 'Like'} ({likes.length})</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800 text-blue-300">
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Comments ({comments.length})</span>
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300"
            aria-label="News options"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-9 z-20 w-40 rounded-xl border border-slate-700 bg-slate-950 py-1 shadow-xl text-xs">
              <button
                type="button"
                onClick={hideNews}
                className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-800 text-slate-200"
              >
                <EyeOff className="w-3.5 h-3.5" /> Hide post
              </button>
              <button
                type="button"
                onClick={reportNews}
                className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-slate-800 text-rose-300"
              >
                <Flag className="w-3.5 h-3.5" /> Report post
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2 pt-2 border-t border-slate-800">
        {comments.map((c) => {
          const isLiked = likedCommentsByMe.has(c.id);
          return (
            <div key={c.id} className="rounded-xl bg-slate-950 border border-slate-800/80 px-3 py-2 text-xs space-y-1">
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

        <form onSubmit={submitComment} className="flex gap-2">
          <input
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a comment on this news..."
            className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-xs outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold"
          >
            Comment
          </button>
        </form>
      </div>
    </div>
  );
}
