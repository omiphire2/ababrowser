'use client';

import { useEffect, useState } from 'react';
import { ThumbsUp, ThumbsDown, Share2, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';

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
  const [voterKey, setVoterKey] = useState('');
  const [voterUserId, setVoterUserId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const newsId = String(postId);
    const localVoteKey = `aba_vote_${newsId}`;

    const loadVotes = async () => {
      let key = '';
      let uid: string | null = null;
      try {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.id) {
          uid = data.user.id;
          key = `user:${data.user.id}`;
        }
      } catch {}

      if (!key) {
        try {
          let anon = localStorage.getItem('aba_voter_anon_id');
          if (!anon) {
            anon = `anon_${Math.random().toString(36).slice(2, 12)}`;
            localStorage.setItem('aba_voter_anon_id', anon);
          }
          key = `anon:${anon}`;
        } catch {
          key = 'anon:default';
        }
      }

      if (!active) return;
      setVoterKey(key);
      setVoterUserId(uid);

      try {
        const { data: rows, error } = await supabase
          .from('news_votes')
          .select('voter_key, vote')
          .eq('news_id', newsId);

        if (!error && Array.isArray(rows) && active) {
          let likes = 0;
          let dislikes = 0;
          let mine: 'like' | 'dislike' | null = null;
          for (const r of rows) {
            if (r.vote === 'like') likes += 1;
            if (r.vote === 'dislike') dislikes += 1;
            if (r.voter_key === key && (r.vote === 'like' || r.vote === 'dislike')) {
              mine = r.vote;
            }
          }
          setLikeCount(likes);
          setDislikeCount(dislikes);
          setVote(mine);
          return;
        }
      } catch {}

      try {
        const saved = localStorage.getItem(localVoteKey);
        if (active && (saved === 'like' || saved === 'dislike')) setVote(saved);
      } catch {}
    };

    loadVotes();
    return () => {
      active = false;
    };
  }, [postId]);

  const toggleVote = async (next: 'like' | 'dislike') => {
    const newsId = String(postId);
    const prevVote = vote;
    const nextVote: 'like' | 'dislike' | null = prevVote === next ? null : next;

    setVote(nextVote);
    setLikeCount((c) => Math.max(0, c + (nextVote === 'like' ? 1 : 0) - (prevVote === 'like' ? 1 : 0)));
    setDislikeCount((c) => Math.max(0, c + (nextVote === 'dislike' ? 1 : 0) - (prevVote === 'dislike' ? 1 : 0)));

    try {
      if (nextVote === null) localStorage.removeItem(`aba_vote_${newsId}`);
      else localStorage.setItem(`aba_vote_${newsId}`, nextVote);
    } catch {}

    if (!voterKey) return;
    try {
      if (nextVote === null) {
        await supabase.from('news_votes').delete().eq('news_id', newsId).eq('voter_key', voterKey);
      } else {
        await supabase.from('news_votes').upsert(
          {
            news_id: newsId,
            voter_key: voterKey,
            user_id: voterUserId,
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
  );
}
