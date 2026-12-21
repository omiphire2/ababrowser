'use client';

import { useEffect, useState } from 'react';
import { ThumbsUp, ThumbsDown, Share2, Check, LogIn } from 'lucide-react';
import { supabase } from '@/lib/supabase';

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

export default function NewsArticleActions({
  postId,
  title,
}: {
  postId: string;
  title: string;
}) {
  const [vote, setVote] = useState<'like' | 'dislike' | null>(null);
  const [likeCount, setLikeCount] = useState(0);
  const [dislikeCount, setDislikeCount] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [authMsg, setAuthMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    let active = true;
    const newsId = String(postId);

    const loadVotes = async () => {
      let uid: string | null = null;
      try {
        const { data } = await supabase.auth.getUser();
        uid = data?.user?.id ?? null;
      } catch {}

      if (!active) return;
      setUserId(uid);

      try {
        const { data: rows, error } = await supabase
          .from('news_votes')
          .select('user_id, voter_key, vote')
          .eq('news_id', newsId);

        if (!error && Array.isArray(rows) && active) {
          let likes = 0;
          let dislikes = 0;
          let mine: 'like' | 'dislike' | null = null;
          for (const r of rows) {
            if (r.vote === 'like') likes += 1;
            if (r.vote === 'dislike') dislikes += 1;
            if (uid && (r.user_id === uid || r.voter_key === `user:${uid}`) && (r.vote === 'like' || r.vote === 'dislike')) {
              mine = r.vote;
            }
          }
          setLikeCount(likes);
          setDislikeCount(dislikes);
          setVote(mine);
        }
      } catch {}
    };

    loadVotes();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      setUserId(session?.user?.id ?? null);
      if (session?.user?.id) setAuthMsg(null);
      loadVotes();
    });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [postId]);

  const toggleVote = async (next: 'like' | 'dislike') => {
    let uid = userId;
    if (!uid) {
      try {
        const { data } = await supabase.auth.getUser();
        uid = data?.user?.id ?? null;
        if (uid) setUserId(uid);
      } catch {}
    }

    if (!uid) {
      setAuthMsg('Please sign in before liking or disliking.');
      return;
    }

    setAuthMsg(null);
    const newsId = String(postId);
    const voterKey = `user:${uid}`;
    const prevVote = vote;
    const nextVote: 'like' | 'dislike' | null = prevVote === next ? null : next;

    setVote(nextVote);
    setLikeCount((c) => Math.max(0, c + (nextVote === 'like' ? 1 : 0) - (prevVote === 'like' ? 1 : 0)));
    setDislikeCount((c) => Math.max(0, c + (nextVote === 'dislike' ? 1 : 0) - (prevVote === 'dislike' ? 1 : 0)));

    try {
      if (nextVote === null) {
        await supabase.from('news_votes').delete().eq('news_id', newsId).eq('voter_key', voterKey);
      } else {
        await supabase.from('news_votes').upsert(
          {
            news_id: newsId,
            voter_key: voterKey,
            user_id: uid,
            vote: nextVote,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'news_id,voter_key' }
        );
      }
    } catch {}
  };

  const handleShare = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
    } catch {}

    try {
      await navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#2b3b24] bg-[#080d07] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleVote('like')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              vote === 'like'
                ? 'border-[#8fb063] bg-[#2f3e22] text-[#dce8cb]'
                : 'border-[#2b3b24] bg-[#070c06] text-slate-200 hover:border-[#6e874c]'
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5 text-[#c8e09e]" />
            <span>{likeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleVote('dislike')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              vote === 'dislike'
                ? 'border-[#8fb063] bg-[#2f3e22] text-[#dce8cb]'
                : 'border-[#2b3b24] bg-[#070c06] text-slate-200 hover:border-[#6e874c]'
            }`}
          >
            <ThumbsDown className="h-3.5 w-3.5 text-[#c8e09e]" />
            <span>{dislikeCount}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#6e874c]/80 bg-[#2f3e22] hover:bg-[#3d522b] px-3.5 py-1.5 text-xs font-semibold text-white transition"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#c8e09e]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5 text-[#c8e09e]" />
              <span>Share</span>
            </>
          )}
        </button>
      </div>

      {authMsg && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#6e874c]/60 bg-[#121c0e] px-3.5 py-2 text-xs text-[#dce8cb]">
          <span>{authMsg}</span>
          <button
            type="button"
            disabled={signingIn}
            onClick={() => startArticleGoogleAuth(setSigningIn, setAuthMsg)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#6e874c]/80 bg-[#2f3e22] disabled:opacity-50 px-2.5 py-1 font-semibold text-white"
          >
            <LogIn className="h-3 w-3 text-[#c8e09e]" />
            <span>{signingIn ? 'Opening...' : 'Sign in'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
