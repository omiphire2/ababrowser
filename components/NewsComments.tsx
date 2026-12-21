'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface CommentItem {
  id: string;
  author: string;
  body: string;
  created_at: string;
}

export default function NewsComments({ postId }: { postId: string }) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [author, setAuthor] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const storageKey = `aba_comments_${postId}`;

    const load = async () => {
      try {
        const { data, error } = await supabase
          .from('news_comments')
          .select('id, user_email, body, created_at')
          .eq('news_id', postId)
          .order('created_at', { ascending: false });

        if (!error && Array.isArray(data) && active) {
          setComments(
            data.map((row: any) => ({
              id: String(row.id),
              author: row.user_email ? `@${String(row.user_email).split('@')[0].replace(/^@/, '')}` : '@reader',
              body: String(row.body || ''),
              created_at: String(row.created_at || ''),
            }))
          );
          return;
        }
      } catch {
        // Fallback to localStorage if table is not present
      }

      try {
        const raw = localStorage.getItem(storageKey);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setComments(parsed);
        }
      } catch {
        // Ignore storage errors
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setStatus(null);

    const handle = (author.trim() || 'reader').replace(/^@/, '');
    const optimistic: CommentItem = {
      id: `local-${Date.now()}`,
      author: `@${handle}`,
      body: trimmed,
      created_at: new Date().toISOString(),
    };

    const nextList = [optimistic, ...comments];
    setComments(nextList);
    setBody('');

    try {
      const { error } = await supabase.from('news_comments').insert({
        news_id: postId,
        user_email: handle,
        body: trimmed,
      });

      if (error) {
        localStorage.setItem(`aba_comments_${postId}`, JSON.stringify(nextList));
        setStatus('Saved locally (comments table not configured yet).');
      } else {
        setStatus('Comment posted.');
      }
    } catch {
      localStorage.setItem(`aba_comments_${postId}`, JSON.stringify(nextList));
      setStatus('Saved locally.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="comments" className="mt-8 rounded-2xl border border-[#2b3b24] bg-[#080d07] p-4 space-y-4">
      <div className="flex items-center gap-2 border-b border-[#24321e] pb-3">
        <MessageCircle className="h-4 w-4 text-[#c8e09e]" />
        <h2 className="text-sm font-bold text-white">Comments ({comments.length})</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <input
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Your handle (optional, e.g. @aba)"
          className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#6e874c] focus:outline-none"
        />
        <div className="flex gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={2}
            placeholder="Add a comment..."
            className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#6e874c] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting || !body.trim()}
            className="self-end inline-flex items-center gap-1.5 rounded-xl border border-[#6e874c]/80 bg-[#2f3e22] hover:bg-[#3d522b] disabled:opacity-40 px-4 py-2.5 text-xs font-semibold text-white transition"
          >
            <Send className="h-3.5 w-3.5 text-[#c8e09e]" />
            <span>Post</span>
          </button>
        </div>
        {status && <p className="text-xs text-[#b4c2a3]">{status}</p>}
      </form>

      <div className="space-y-2.5">
        {comments.length === 0 ? (
          <p className="text-xs text-slate-400">No comments yet. Be the first to reply.</p>
        ) : (
          comments.map((c) => (
            <div key={c.id} className="rounded-xl border border-[#1d2a18] bg-[#070c06] p-3 space-y-1">
              <div className="text-xs font-semibold text-[#c8e09e]">{c.author}</div>
              <p className="text-sm text-slate-200 whitespace-pre-line">{c.body}</p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
