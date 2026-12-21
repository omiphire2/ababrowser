'use client';
import { notifyUserEvent } from '@/lib/notify';

import { useEffect, useState } from 'react';
import { BellRing, Check, Plus } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function LatestPostFollowButton({
  creatorId,
  creatorName = 'this creator',
  onChange,
}: {
  creatorId: string;
  creatorName?: string;
  onChange?: (following: boolean) => void;
}) {
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [followers, setFollowers] = useState(0);
  const [busy, setBusy] = useState(false);

  const refresh = async (uid: string | null) => {
    if (!creatorId) return;

    const { count } = await supabase
      .from('user_follows')
      .select('*', { count: 'exact', head: true })
      .eq('following_id', creatorId);

    setFollowers(count ?? 0);

    if (uid && uid !== creatorId) {
      const { data } = await supabase
        .from('user_follows')
        .select('id')
        .eq('follower_id', uid)
        .eq('following_id', creatorId)
        .maybeSingle();
      const isF = Boolean(data?.id);
      setFollowing(isF);
      onChange?.(isF);
    } else {
      setFollowing(false);
    }
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      const uid = data?.user?.id ?? null;
      setViewerId(uid);
      refresh(uid);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!active) return;
      const uid = session?.user?.id ?? null;
      setViewerId(uid);
      refresh(uid);
    });

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, [creatorId]);

  const handleToggle = async () => {
    if (!creatorId || busy) return;

    let uid = viewerId;
    if (!uid) {
      const redirectTo = typeof window !== 'undefined' ? window.location.href : undefined;
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: redirectTo ? { redirectTo } : undefined,
      });
      return;
    }

    if (uid === creatorId) return;

    setBusy(true);
    try {
      if (following) {
        const { error } = await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', uid)
          .eq('following_id', creatorId);
        if (!error) {
          setFollowing(false);
          onChange?.(false);
        }
      } else {
        const { error } = await supabase.from('user_follows').insert({
          follower_id: uid,
          following_id: creatorId,
        });
        if (!error) {
          setFollowing(true);
          onChange?.(true);
          await notifyUserEvent({
            kind: 'follow_request',
            recipientId: creatorId,
            title: 'New follower',
            body: 'Someone followed your profile.',
            linkUrl: '/fast-browser/profile',
          });
        }
      }
      await refresh(uid);
    } finally {
      setBusy(false);
    }
  };

  if (!creatorId || viewerId === creatorId) return null;

  return (
    <button
      type="button"
      disabled={busy}
      onClick={handleToggle}
      title={
        following
          ? `Following ${creatorName} for latest posts`
          : `Follow ${creatorName} for latest posts`
      }
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
        following
          ? 'border-[#8fb063] bg-[#2f3e22] text-[#dce8cb]'
          : 'border-[#6e874c]/80 bg-[#4d6834] hover:bg-[#5d7b40] text-white'
      }`}
    >
      {following ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#c8e09e]" />
          <span>Following</span>
          <BellRing className="h-3 w-3 text-[#c8e09e]" />
        </>
      ) : (
        <>
          <Plus className="h-3.5 w-3.5" />
          <span>Follow</span>
        </>
      )}
      <span className="ml-0.5 rounded-full bg-black/30 px-1.5 py-0.5 text-[10px] text-[#dce8cb]">
        {followers}
      </span>
    </button>
  );
}
