'use client';
import { notifyUserEvent, resolvePostAuthorId } from '@/lib/notify';

import { useEffect, useState } from 'react';
import { MessageCircle, Send, LogIn, Pencil, Trash2, Check, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface CommentItem {
  id: string;
  userId: string | null;
  author: string;
  body: string;
  created_at: string;
}

function getDisplayName(user: any): string {
  const meta = user?.user_metadata || {};
  const raw =
    meta.username ||
    meta.full_name ||
    meta.name ||
    (typeof user?.email === 'string' ? user.email.split('@')[0] : '') ||
    'user';
  return String(raw).trim().replace(/^@/, '');
}

function formatAuthor(userEmail: any): string {
  if (!userEmail) return '@user';
  return `@${String(userEmail).split('@')[0].replace(/^@/, '')}`;
}

async function startArticleGoogleAuth(
  setBusy?: (v: boolean) => void,
  setMsg?: (m: string | null) => void
) {
  try {
    setBusy?.(true);
    setMsg?.(null);
    const currentUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}${window.location.search}`
        : undefined;
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(
          'aba_auth_next',
          `${window.location.pathname}${window.location.search}`
        );
      }
    } catch {}
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: currentUrl ? { redirectTo: currentUrl } : undefined,
    });
    if (error) setMsg?.(error.message);
  } catch (err: any) {
    setMsg?.(err?.message || 'Could not start Google sign-in.');
  } finally {
    setBusy?.(false);
  }
}

export default function NewsComments({ postId }: { postId: string }) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data?.user ?? null);
      setAuthLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const { data, error } = await supabase
        .from('news_comments')
        .select('id, user_id, user_email, body, created_at')
        .eq('news_id', postId)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data) && active) {
        setComments(
          data.map((row: any) => ({
            id: String(row.id),
            userId: row.user_id ? String(row.user_id) : null,
            author: formatAuthor(row.user_email),
            body: String(row.body || ''),
            created_at: String(row.created_at || ''),
          }))
        );
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [postId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatus('Please sign in first to post a comment.');
      return;
    }

    const trimmed = body.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setStatus(null);

    const username = getDisplayName(user);
    const { data, error } = await supabase
      .from('news_comments')
      .insert({
        news_id: postId,
        user_id: user.id,
        user_email: username,
        body: trimmed,
      })
      .select('id, user_id, user_email, body, created_at')
      .single();

    if (error) {
      setStatus(`Failed to post comment: ${error.message}`);
    } else if (data) {
      try {
        const { data: postRow } = await supabase
          .from('news_posts')
          .select('id, title, author_id, user_id, creator_id, author_email')
          .eq('id', postId)
          .maybeSingle();

        const authorId = await resolvePostAuthorId(postRow);
        if (authorId && authorId !== user.id) {
          const { data: sess } = await supabase.auth.getSession();
          const accessToken = sess?.session?.access_token;
          if (accessToken) {
            const res = await fetch('/api/notifications', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({
                kind: 'comment',
                recipientId: authorId,
                title: `New comment on "${postRow?.title || 'your post'}"`,
                body: `${username}: ${trimmed}`,
                linkUrl: `/fast-browser/news/${postId}#comments`,
              }),
            });
            if (!res.ok) {
              const errText = await res.text().catch(() => '');
              console.warn('Comment notification failed:', res.status, errText);
            }
          }
        }
      } catch (err) {
        console.warn('Comment notification error:', err);
      }
      setComments((prev) => [
        {
          id: String(data.id),
          userId: data.user_id ? String(data.user_id) : user.id,
          author: formatAuthor(data.user_email || username),
          body: String(data.body || trimmed),
          created_at: String(data.created_at || new Date().toISOString()),
        },
        ...prev,
      ]);
      setBody('');
      setStatus('Comment posted.');
    }

    setSubmitting(false);
  };

  const startEdit = (comment: CommentItem) => {
    setEditingId(comment.id);
    setEditBody(comment.body);
    setStatus(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditBody('');
  };

  const saveEdit = async (commentId: string) => {
    if (!user) return;
    const trimmed = editBody.trim();
    if (!trimmed || busyId) return;

    setBusyId(commentId);
    setStatus(null);

    const { data, error } = await supabase
      .from('news_comments')
      .update({ body: trimmed })
      .eq('id', commentId)
      .eq('user_id', user.id)
      .select('id, user_id, user_email, body, created_at')
      .single();

    if (error) {
      setStatus(`Failed to update comment: ${error.message}`);
    } else {
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? { ...c, body: data ? String(data.body || trimmed) : trimmed }
            : c
        )
      );
      setEditingId(null);
      setEditBody('');
      setStatus('Comment updated.');
    }

    setBusyId(null);
  };

  const handleDelete = async (commentId: string) => {
    if (!user || busyId) return;

    setBusyId(commentId);
    setStatus(null);

    const { error } = await supabase
      .from('news_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', user.id);

    if (error) {
      setStatus(`Failed to delete comment: ${error.message}`);
    } else {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      if (editingId === commentId) cancelEdit();
      setStatus('Comment deleted.');
    }

    setBusyId(null);
  };

  return (
    <section id="comments" className="mt-8 rounded-2xl border border-[#2b3b24] bg-[#080d07] p-4 space-y-4">
      <div className="flex items-center gap-2 border-b border-[#24321e] pb-3">
        <MessageCircle className="h-4 w-4 text-[#c8e09e]" />
        <h2 className="text-sm font-bold text-white">Comments ({comments.length})</h2>
      </div>

      {authLoading ? (
        <p className="text-xs text-slate-400">Checking sign-in status...</p>
      ) : !user ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#2b3b24] bg-[#070c06] p-3">
          <p className="text-xs text-[#b4c2a3]">Sign in to post a comment with your username.</p>
          <button
            type="button"
            disabled={signingIn}
            onClick={() => startArticleGoogleAuth(setSigningIn, setStatus)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#6e874c]/80 bg-[#2f3e22] hover:bg-[#3d522b] disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition"
          >
            <LogIn className="h-3.5 w-3.5 text-[#c8e09e]" />
            <span>{signingIn ? 'Opening...' : 'Sign in'}</span>
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-2.5">
          <p className="text-xs text-[#b4c2a3]">
            Commenting as <span className="font-semibold text-[#c8e09e]">@{getDisplayName(user)}</span>
          </p>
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
      )}

      <div className="space-y-2.5">
        {comments.length === 0 ? (
          <p className="text-xs text-slate-400">No comments yet. Be the first to reply.</p>
        ) : (
          comments.map((c) => {
            const isOwner = Boolean(user?.id && c.userId && c.userId === user.id);
            const isEditing = editingId === c.id;
            const isBusy = busyId === c.id;

            return (
              <div key={c.id} className="rounded-xl border border-[#1d2a18] bg-[#070c06] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-[#c8e09e]">{c.author}</div>
                  {isOwner && !isEditing && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        disabled={Boolean(busyId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#2b3b24] bg-[#0d140b] hover:border-[#6e874c] px-2 py-1 text-[11px] text-[#dce8cb] disabled:opacity-40"
                      >
                        <Pencil className="h-3 w-3 text-[#c8e09e]" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        disabled={Boolean(busyId)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-900/60 bg-red-950/30 hover:bg-red-950/60 px-2 py-1 text-[11px] text-red-200 disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      rows={2}
                      className="w-full rounded-xl border border-[#6e874c] bg-[#070c06] px-3 py-2 text-sm text-white focus:outline-none"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => saveEdit(c.id)}
                        disabled={isBusy || !editBody.trim()}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#6e874c]/80 bg-[#2f3e22] hover:bg-[#3d522b] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        <Check className="h-3.5 w-3.5 text-[#c8e09e]" />
                        <span>Save</span>
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#2b3b24] bg-[#0d140b] px-3 py-1.5 text-xs text-slate-300 disabled:opacity-40"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-200 whitespace-pre-line">{c.body}</p>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
