'use client';

import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Heart, MessageCircle, Repeat2, Quote, EyeOff, Flag, Smile } from 'lucide-react';

type CommentRow = {
  id: string;
  news_id: string;
  user_id: string;
  user_email: string | null;
  body: string;
  created_at: string;
};

type Props = {
  postId: string;
  title?: string;
  authorHandle?: string;
  onHide?: (postId: string) => void;
  onRepost?: (postId: string, quoteText?: string) => Promise<void> | void;
};

const EMOJIS = ['👍', '🔥', '😂', '😮', '😢'];

export default function FeedPostControls({ postId, title, authorHandle, onHide, onRepost }: Props) {
  const [user, setUser] = useState<any>(null);
  const [likes, setLikes] = useState<{ user_id: string }[]>([]);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [commentLikes, setCommentLikes] = useState<{ comment_id: string; user_id: string }[]>([]);
  const [reactions, setReactions] = useState<{ user_id: string; reason: string }[]>([]);

  const [showComments, setShowComments] = useState(false);
  const [showEmojiRow, setShowEmojiRow] = useState(false);
  const [showQuoteBox, setShowQuoteBox] = useState(false);
  const [showReportBox, setShowReportBox] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState('');
  const [commentDraft, setCommentDraft] = useState('');
  const [abuseReason, setAbuseReason] = useState('Abusive / hate speech');
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    const [{ data: u }, { data: l }, { data: c }, { data: cl }, { data: r }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from('news_likes').select('user_id').eq('news_id', postId),
      supabase.from('news_comments').select('*').eq('news_id', postId).order('created_at', { ascending: true }),
      supabase.from('news_comment_likes').select('comment_id,user_id'),
      supabase.from('news_reports').select('reporter_id,reason').eq('news_id', postId).like('reason', 'reaction:%'),
    ]);

    setUser(u?.user ?? null);
    setLikes(l ?? []);
    setComments(c ?? []);

    const ids = new Set((c ?? []).map((x: CommentRow) => x.id));
    setCommentLikes((cl ?? []).filter((x: any) => ids.has(x.comment_id)));
    setReactions((r ?? []).map((x: any) => ({ user_id: x.reporter_id, reason: x.reason })));
  };

  useEffect(() => {
    load();
  }, [postId]);

  const likedByMe = useMemo(() => !!user?.id && likes.some((x) => x.user_id === user.id), [likes, user?.id]);

  const reactionSummary = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of reactions) {
      const emoji = r.reason.replace('reaction:', '');
      counts[emoji] = (counts[emoji] || 0) + 1;
    }
    return counts;
  }, [reactions]);

  const commentLikeCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const x of commentLikes) m[x.comment_id] = (m[x.comment_id] || 0) + 1;
    return m;
  }, [commentLikes]);

  const likedCommentIds = useMemo(() => {
    if (!user?.id) return new Set<string>();
    return new Set(commentLikes.filter((x) => x.user_id === user.id).map((x) => x.comment_id));
  }, [commentLikes, user?.id]);

  const requireAuth = async () => {
    if (user) return true;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.href },
    });
    return false;
  };

  const toggleLike = async () => {
    if (!(await requireAuth())) return;
    if (likedByMe) {
      await supabase.from('news_likes').delete().eq('news_id', postId).eq('user_id', user.id);
    } else {
      await supabase.from('news_likes').insert({ news_id: postId, user_id: user.id });
    }
    load();
  };

  const reactEmoji = async (emoji: string) => {
    setShowEmojiRow(false);
    if (!(await requireAuth())) return;
    await supabase.from('news_reports').insert({
      news_id: postId,
      reporter_id: user.id,
      reason: `reaction:${emoji}`,
    });
    setNotice(`Reacted ${emoji}`);
    load();
  };

  const handleRepost = async () => {
    if (!(await requireAuth())) return;
    if (onRepost) {
      await onRepost(postId);
    } else {
      await supabase.from('posts').insert({
        author_id: user.id,
        author_email: user.email,
        content: `Reposted ${authorHandle || 'news'}: ${title || postId}`,
      });
    }
    setNotice('Reposted.');
  };

  const handleQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await requireAuth())) return;
    const text = quoteDraft.trim();
    if (!text) return;
    if (onRepost) {
      await onRepost(postId, text);
    } else {
      await supabase.from('posts').insert({
        author_id: user.id,
        author_email: user.email,
        content: title || postId,
        quote_content: text,
      });
    }
    setQuoteDraft('');
    setShowQuoteBox(false);
    setNotice('Quote posted.');
  };

  const addComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await requireAuth())) return;
    const body = commentDraft.trim();
    if (!body) return;
    const { error } = await supabase.from('news_comments').insert({
      news_id: postId,
      user_id: user.id,
      user_email: user.email,
      body,
    });
    if (error) return setNotice(error.message);
    setCommentDraft('');
    setShowComments(true);
    load();
  };

  const toggleCommentLike = async (commentId: string) => {
    if (!(await requireAuth())) return;
    if (likedCommentIds.has(commentId)) {
      await supabase.from('news_comment_likes').delete().eq('comment_id', commentId).eq('user_id', user.id);
    } else {
      await supabase.from('news_comment_likes').insert({ comment_id: commentId, user_id: user.id });
    }
    load();
  };

  const hidePost = async () => {
    if (user?.id) {
      await supabase.from('hidden_news').upsert({ user_id: user.id, news_id: postId });
    }
    onHide?.(postId);
    setNotice('Post hidden.');
  };

  const submitAbuseReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await requireAuth())) return;
    const { error } = await supabase.from('news_reports').insert({
      news_id: postId,
      reporter_id: user.id,
      reason: `abuse:${abuseReason}`,
    });
    setShowReportBox(false);
    setNotice(error ? error.message : 'Reported for abuse.');
  };

  return (
    <div className="mt-3 pt-2.5 border-t border-white/10 space-y-2 text-xs text-slate-200">
      {notice && <div className="text-[11px] text-emerald-300">{notice}</div>}

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={toggleLike}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-rose-300"
        >
          <Heart className={`w-3.5 h-3.5 ${likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} />
          <span>{likedByMe ? 'Unlike' : 'Like'} ({likes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setShowEmojiRow((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-amber-300"
        >
          <Smile className="w-3.5 h-3.5" />
          <span>React</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-blue-300"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>Comments ({comments.length})</span>
        </button>

        <button
          type="button"
          onClick={handleRepost}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-emerald-300"
        >
          <Repeat2 className="w-3.5 h-3.5" />
          <span>Repost</span>
        </button>

        <button
          type="button"
          onClick={() => setShowQuoteBox((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-cyan-300"
        >
          <Quote className="w-3.5 h-3.5" />
          <span>Quote</span>
        </button>

        <button
          type="button"
          onClick={hidePost}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-slate-300"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>Hide</span>
        </button>

        <button
          type="button"
          onClick={() => setShowReportBox((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Report</span>
        </button>
      </div>

      {Object.keys(reactionSummary).length > 0 && (
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {Object.entries(reactionSummary).map(([emoji, count]) => (
            <span key={emoji} className="px-2 py-0.5 rounded-full bg-white/10">
              {emoji} {count}
            </span>
          ))}
        </div>
      )}

      {showEmojiRow && (
        <div className="flex items-center gap-1.5">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => reactEmoji(emoji)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-white/15 hover:bg-white/10"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {showQuoteBox && (
        <form onSubmit={handleQuote} className="flex gap-2">
          <input
            value={quoteDraft}
            onChange={(e) => setQuoteDraft(e.target.value)}
            placeholder="Quote this post with your thoughts..."
            className="flex-1 rounded-lg bg-slate-950 border border-white/15 px-3 py-1.5 text-xs outline-none"
          />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">
            Quote Post
          </button>
        </form>
      )}

      {showReportBox && (
        <form onSubmit={submitAbuseReport} className="flex flex-wrap gap-2">
          <select
            value={abuseReason}
            onChange={(e) => setAbuseReason(e.target.value)}
            className="rounded-lg bg-slate-950 border border-white/15 px-2.5 py-1.5 text-xs outline-none"
          >
            <option value="Abusive / hate speech">Abusive / hate speech</option>
            <option value="Harassment or threats">Harassment or threats</option>
            <option value="Spam or scam">Spam or scam</option>
            <option value="NSFW / graphic violence">NSFW / graphic violence</option>
          </select>
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold">
            Submit Report
          </button>
        </form>
      )}

      {showComments && (
        <div className="space-y-2 pt-2 border-t border-white/10">
          {comments.map((c) => {
            const liked = likedCommentIds.has(c.id);
            return (
              <div key={c.id} className="rounded-lg bg-slate-950/90 border border-white/10 px-3 py-2 space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-200">{c.user_email || c.user_id}</span>
                  <span>{new Date(c.created_at).toLocaleTimeString()}</span>
                </div>
                <p className="text-slate-100">{c.body}</p>
                <button
                  type="button"
                  onClick={() => toggleCommentLike(c.id)}
                  className="inline-flex items-center gap-1 text-[11px] text-rose-300"
                >
                  <Heart className={`w-3 h-3 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
                  <span>{liked ? 'Unlike' : 'Like'} ({commentLikeCounts[c.id] || 0})</span>
                </button>
              </div>
            );
          })}

          <form onSubmit={addComment} className="flex gap-2">
            <input
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 rounded-lg bg-slate-950 border border-white/15 px-3 py-1.5 text-xs outline-none"
            />
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">
              Reply
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
