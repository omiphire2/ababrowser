'use client';

import { useEffect, useState } from 'react';
import { UserCheck, UserPlus } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function FollowButton({
  targetUserId,
  compact = false,
  onCountsChange,
}: {
  targetUserId: string;
  compact?: boolean;
  onCountsChange?: (counts: { followers: number; following: number }) => void;
}) {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const loadFollowState = async (uid: string | null) => {
    if (!targetUserId) return;

    const [{ count: followers }, { count: following }] = await Promise.all([
      supabase
        .from('user_follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', targetUserId),
      supabase
        .from('user_follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', targetUserId),
    ]);

    const fCount = followers ?? 0;
    const gCount = following ?? 0;
    setFollowersCount(fCount);
    setFollowingCount(gCount);
    onCountsChange?.({ followers: fCount, following: gCount });

    if (uid && uid !== targetUserId) {
      const { data } = await supabase
        .from('user_follows')
        .select('id')
        .eq('follower_id', uid)
        .eq('following_id', targetUserId)
        .maybeSingle();
      setIsFollowing(Boolean(data?.id));
    } else {
      setIsFollowing(false);
    }
  };

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const uid = data?.user?.id ?? null;
      setCurrentUserId(uid);
      loadFollowState(uid);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const uid = session?.user?.id ?? null;
      setCurrentUserId(uid);
      loadFollowState(uid);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [targetUserId]);

  const toggleFollow = async () => {
    if (!targetUserId || busy) return;

    let uid = currentUserId;
    if (!uid) {
      const redirectTo =
        typeof window !== 'undefined' ? window.location.href : undefined;
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: redirectTo ? { redirectTo } : undefined,
      });
      return;
    }

    if (uid === targetUserId) return;

    setBusy(true);
    try {
      if (isFollowing) {
        const { error } = await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', uid)
          .eq('following_id', targetUserId);
        if (!error) {
          setIsFollowing(false);
          setFollowersCount((c) => Math.max(0, c - 1));
        }
      } else {
        const { error } = await supabase.from('user_follows').insert({
          follower_id: uid,
          following_id: targetUserId,
        });
        if (!error) {
          setIsFollowing(true);
          setFollowersCount((c) => c + 1);
        }
      }
      await loadFollowState(uid);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-2">
      {currentUserId !== targetUserId && (
        <button
          type="button"
          disabled={busy}
          onClick={toggleFollow}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
            isFollowing
              ? 'border-[#8fb063] bg-[#2f3e22] text-[#dce8cb]'
              : 'border-[#6e874c]/80 bg-[#4d6834] hover:bg-[#5d7b40] text-white'
          }`}
        >
          {isFollowing ? (
            <>
              <UserCheck className="h-3.5 w-3.5 text-[#c8e09e]" />
              <span>Following</span>
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5" />
              <span>Follow</span>
            </>
          )}
        </button>
      )}

      {!compact && (
        <div className="flex items-center gap-2 text-xs text-[#b7c7a5]">
          <span>
            <strong className="text-white">{followersCount}</strong> followers
          </span>
          <span>•</span>
          <span>
            <strong className="text-white">{followingCount}</strong> following
          </span>
        </div>
      )}
    </div>
  );
}
