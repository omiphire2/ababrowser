'use client';
import { notifyUserEvent } from '@/lib/notify';
import LatestPostFollowButton from '@/components/LatestPostFollowButton';

import SiteFooter from '@/components/SiteFooter';
import BrandLogo from '@/components/BrandLogo';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { isFieldHidden } from '@/lib/profilePrivacy';
import ProfilePrivacyEditor from '@/components/ProfilePrivacyEditor';
import { getCurrentProfile, isProfileComplete } from '@/lib/profile';
import { ArrowLeft, Bell, BellOff, UserPlus, UserCheck, Copy, Check, Globe } from 'lucide-react';

function UserByUsernameInner() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center text-sm text-slate-400">
          Loading profile...
        </main>
      }
    >
      <PublicProfileContent />
    </Suspense>
  );
}

function PublicProfileContent() {
  const params = useParams<{ username: string }>();
  const router = useRouter();
  const targetUsername = (params?.username || '').toLowerCase();
  const usernameParam = targetUsername;

  const [target, setTarget] = useState<any>(null);
  const [me, setMe] = useState<any>(null);
  const [myProfile, setMyProfile] = useState<any>(null);
  const [friendStatus, setFriendStatus] = useState<'none' | 'pending_sent' | 'pending_received' | 'accepted'>('none');
  const [showQuickBox, setShowQuickBox] = useState(false);
  const [quickMsg, setQuickMsg] = useState('');
  const [quickStatus, setQuickStatus] = useState<string | null>(null);
  const [sendingQuick, setSendingQuick] = useState(false);
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [relBusy, setRelBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const isOwner = Boolean(me?.id && target?.id && me.id === target.id);

  useEffect(() => {
    async function load() {
      const [{ data: baseProf }, { user, profile }] = await Promise.all([
        supabase.from('profiles').select('id,username').eq('username', targetUsername).maybeSingle(),
        getCurrentProfile(),
      ]);
      let prof: any = null;
      if (baseProf?.id) {
        const { data: rpcProf, error: rpcErr } = await supabase.rpc('get_public_profile', {
          target_user_id: baseProf.id,
        });
        if (!rpcErr && rpcProf) {
          prof = rpcProf;
        } else {
          const { data: fullProf } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', baseProf.id)
            .maybeSingle();
          prof = fullProf;
        }
      }
      setTarget(prof);
      if (prof?.id) {
        const isSelfView = Boolean(user?.id && user.id === prof.id);
        const { data: postsData, error: postsErr } = await supabase
          .from('news_posts')
          .select('*')
          .eq('author_id', prof.id)
          .order('created_at', { ascending: false })
          .limit(30);
        if (!postsErr && Array.isArray(postsData)) {
          setUserPosts(postsData);
        } else {
          // Fallback if schema uses user_id instead of author_id
          const { data: altPosts } = await supabase
            .from('news_posts')
            .select('*')
            .eq('user_id', prof.id)
            .order('created_at', { ascending: false })
            .limit(30);
          setUserPosts(Array.isArray(altPosts) ? altPosts : []);
        }
      }

      setMe(user);
      setMyProfile(profile);

      if (user && prof && user.id !== prof.id) {
        const [{ data: reqs }, { data: sub }] = await Promise.all([
          supabase
            .from('friend_requests')
            .select('*')
            .or(
              `and(requester_id.eq.${user.id},recipient_id.eq.${prof.id}),and(requester_id.eq.${prof.id},recipient_id.eq.${user.id})`
            )
            .maybeSingle(),
          supabase
            .from('post_notifications')
            .select('*')
            .eq('subscriber_id', user.id)
            .eq('target_user_id', prof.id)
            .maybeSingle(),
        ]);

        if (reqs?.status === 'accepted') setFriendStatus('accepted');
        else if (reqs?.status === 'pending' && reqs.requester_id === user.id) setFriendStatus('pending_sent');
        else if (reqs?.status === 'pending' && reqs.recipient_id === user.id) setFriendStatus('pending_received');
        else setFriendStatus('none');
        const { data: blk } = await supabase
          .from('blocked_users')
          .select('id')
          .eq('blocker_id', user.id)
          .eq('blocked_user_id', prof.id)
          .maybeSingle();
        setIsBlocked(Boolean(blk));

        setNotifEnabled(Boolean(sub?.enabled));
      }
      setLoading(false);
    }
    if (targetUsername) load();
  }, [targetUsername]);

  function requireCompleteProfile(): boolean {
    if (!me) {
      router.push('/fast-browser/profile');
      return false;
    }
    if (!isProfileComplete(myProfile)) {
      setMsg('Complete your profile (username, full name, phone, bio) before adding friends or turning on alerts.');
      return false;
    }
    return true;
  }

  async function handleFriendAction() {
    if (!requireCompleteProfile() || !target) return;
    if (friendStatus === 'none') {
      const { error } = await supabase.from('friend_requests').insert({
        requester_id: me.id,
        recipient_id: target.id,
        status: 'pending',
      });
      if (error) setMsg(error.message);
      else {
        setFriendStatus('pending_sent');
        setMsg('Friend request sent!');
        await notifyUserEvent({
          kind: 'friend_request',
          recipientId: target.id,
          title: 'New friend request',
          body: `${myProfile?.full_name || myProfile?.username || 'Someone'} sent you a friend request.`,
          linkUrl: '/fast-browser/profile',
        });
      }
    } else if (friendStatus === 'pending_received') {
      await supabase
        .from('friend_requests')
        .update({ status: 'accepted' })
        .eq('requester_id', target.id)
        .eq('recipient_id', me.id);
      setFriendStatus('accepted');
      setMsg('Friend request accepted!');
    }
  }

  async function handleToggleNotify() {
    if (!requireCompleteProfile() || !target) return;
    const next = !notifEnabled;
    const { error } = await supabase.from('post_notifications').upsert(
      { subscriber_id: me.id, target_user_id: target.id, enabled: next },
      { onConflict: 'subscriber_id,target_user_id' }
    );
    if (error) setMsg(error.message);
    else {
      setNotifEnabled(next);
      setMsg(next ? 'Post notifications turned ON.' : 'Post notifications turned OFF.');
    }
  }

  async function handleUnfriend() {
    if (!me?.id || !target?.id || relBusy) return;
    setRelBusy(true);
    try {
      const { data: deleted, error } = await supabase
        .from('friend_requests')
        .delete()
        .or(
          `and(requester_id.eq.${me.id},recipient_id.eq.${target.id}),and(requester_id.eq.${target.id},recipient_id.eq.${me.id})`
        )
        .select('id');
      if (error) {
        setMsg(error.message);
        return;
      }
      if (!deleted || deleted.length === 0) {
        setMsg('Could not remove friend (check friend_requests DELETE RLS policy).');
        return;
      }
      await supabase
        .from('post_notifications')
        .delete()
        .eq('subscriber_id', me.id)
        .eq('target_user_id', target.id);
      setFriendStatus('none');
      setNotifEnabled(false);
      setMsg('Removed from friends.');
    } finally {
      setRelBusy(false);
    }
  }

  async function handleToggleBlock() {
    if (!me?.id || !target?.id || relBusy) return;
    setRelBusy(true);
    try {
      if (isBlocked) {
        const { error } = await supabase
          .from('blocked_users')
          .delete()
          .eq('blocker_id', me.id)
          .eq('blocked_user_id', target.id);
        if (error) {
          setMsg(error.message);
          return;
        }
        setIsBlocked(false);
        setMsg('User unblocked.');
      } else {
        const { error } = await supabase.from('blocked_users').upsert(
          { blocker_id: me.id, blocked_user_id: target.id },
          { onConflict: 'blocker_id,blocked_user_id' }
        );
        if (error) {
          setMsg(error.message);
          return;
        }
        await supabase
          .from('friend_requests')
          .delete()
          .or(
            `and(requester_id.eq.${me.id},recipient_id.eq.${target.id}),and(requester_id.eq.${target.id},recipient_id.eq.${me.id})`
          );
        await supabase
          .from('post_notifications')
          .delete()
          .eq('subscriber_id', me.id)
          .eq('target_user_id', target.id);
        setIsBlocked(true);
        setFriendStatus('none');
        setNotifEnabled(false);
        setMsg('User blocked.');
      }
    } finally {
      setRelBusy(false);
    }
  }

  function copyShareLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center text-sm text-slate-400">Loading profile...</main>;
  }

  if (!target) {
    const isAcceptedFriend = friendStatus === 'accepted';
  


  return (
      <main className="min-h-screen bg-[#070b14] text-white p-6">
        <div className="max-w-2xl mx-auto space-y-4">
          <Link href="/fast-browser" className="text-blue-400 text-sm inline-flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Back to Feed
          </Link>
          <div className="bg-slate-900 border border-white/10 rounded-3xl p-8 text-center">Profile not found.</div>
        </div>
      </main>
    );
  }

  const socialsHidden = isFieldHidden(target, 'socials', Boolean(me?.id && target?.id && me.id === target.id));
  const websiteHidden = isFieldHidden(target, 'website_url', Boolean(me?.id && target?.id && me.id === target.id));
  const links = [
    ['X', socialsHidden ? null : (target?.x_url || target?.twitter_url)],
    ['Instagram', socialsHidden ? null : target?.instagram_url],
    ['Facebook', socialsHidden ? null : target?.facebook_url],
    ['TikTok', socialsHidden ? null : target?.tiktok_url],
    ['YouTube', socialsHidden ? null : target?.youtube_url],
    ['WhatsApp', socialsHidden ? null : target?.whatsapp],
    ['Website', websiteHidden ? null : target?.website_url],
  ].filter(([, url]) => Boolean(url));

  const isSelf = me && me.id === target.id;


  async function handleQuickSend(e: React.FormEvent) {
    e.preventDefault();
    setQuickStatus(null);
    const trimmed = quickMsg.trim();
    if (!trimmed || !target?.id) return;
    setSendingQuick(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth?.user?.id;
      if (!uid) {
        setQuickStatus('Sign in to send a message.');
        return;
      }
      const { error } = await supabase.from('friend_messages').insert({
        sender_id: uid,
        recipient_id: target.id,
        body: trimmed,
      });
      if (error) {
        setQuickStatus(error.message);
      } else {
        setQuickMsg('');
        setQuickStatus('Sent! Open full chat to view media & reactions.');
      }
    } finally {
      setSendingQuick(false);
    }
  }
  return (
    <main className="min-h-screen bg-[#070b14] text-white pb-16">
      <header className="sticky top-0 z-20 bg-[#070b14]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/fast-browser" className="text-slate-300 hover:text-white text-sm inline-flex items-center gap-2 font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Feed
          </Link>
          <button onClick={copyShareLink} className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Share Link'}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 space-y-5">
        {msg && <div className="bg-blue-950/60 border border-blue-700/50 text-blue-200 px-4 py-3 rounded-2xl text-sm">{msg}</div>}

        <div className="bg-slate-900/80 border border-white/10 rounded-3xl overflow-hidden">
          <div className="h-40 sm:h-52 w-full bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950">
            {target.banner_url && (
              <img src={target.banner_url} alt="Profile banner" className="w-full h-full object-cover" />
            )}
          </div>
          <div className="px-6 pb-6 -mt-12 sm:-mt-14 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full ring-4 ring-slate-900 bg-slate-800 overflow-hidden shrink-0">
                  {target.avatar_url ? (
                    <img src={target.avatar_url} alt={target.full_name || target.username} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-slate-400">
                      {(target.full_name || target.username || 'A')[0]?.toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="pb-1">
                  <h1 className="text-2xl font-extrabold">{target.full_name || target.username}</h1>
                  <p className="text-blue-400 text-sm font-mono">@{target.username}</p>
                </div>
              </div>

            {!isSelf && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={friendStatus === 'accepted' ? handleUnfriend : handleFriendAction}
                  disabled={friendStatus === 'pending_sent' || relBusy}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {friendStatus === 'accepted' ? (
                    <><UserCheck className="w-4 h-4" /> Friends</>
                  ) : friendStatus === 'pending_sent' ? (
                    'Request Sent'
                  ) : friendStatus === 'pending_received' ? (
                    'Accept Request'
                  ) : (
                    <><UserPlus className="w-4 h-4" /> Add Friend</>
                  )}
                </button>
                <button
                  onClick={handleToggleNotify}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border ${
                    notifEnabled
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                      : 'bg-slate-800 border-white/10 text-slate-200'
                  }`}
                >
                  {notifEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                  {notifEnabled ? 'Alerts On' : 'Notify Posts'}
                </button>
            {target?.id && (
              <LatestPostFollowButton
                creatorId={target.id}
                creatorName={target?.full_name || target?.username || 'this creator'}
              />
            )}
            {(target?.id || usernameParam) && (
              <>
                <Link
              href={`/fast-browser/chat/${encodeURIComponent(target?.username || usernameParam)}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#9cb575]/40 bg-[#9cb575]/15 px-3.5 py-2 text-xs font-semibold text-[#d8ebb8] hover:bg-[#9cb575]/25"
            >
              Message
            </Link>
                <button
                  type="button"
                  onClick={() => setShowQuickBox((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-slate-700"
                >
                  {showQuickBox ? 'Close Box' : 'Quick Box'}
                </button>
              </>
            )}
              </div>
            )}
          </div>

            {showQuickBox && (
              <form onSubmit={handleQuickSend} className="mt-3 space-y-2 rounded-2xl border border-white/10 bg-slate-950/80 p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Quick Message Box (friends only)</span>
                  <Link
                    href={`/fast-browser/chat/${encodeURIComponent(target?.username || usernameParam)}`}
                    className="text-[#9cb575] hover:underline"
                  >
                    Open full chat
                  </Link>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickMsg}
                    onChange={(e) => setQuickMsg(e.target.value)}
                    placeholder={`Message ${target?.full_name || target?.username || 'friend'}...`}
                    className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-white focus:border-[#9cb575] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingQuick || !quickMsg.trim()}
                    className="rounded-xl bg-[#9cb575] px-3.5 py-2 text-xs font-bold text-slate-950 disabled:opacity-50"
                  >
                    {sendingQuick ? '...' : 'Send'}
                  </button>
                </div>
                {quickStatus && <p className="text-[11px] text-emerald-300">{quickStatus}</p>}
              </form>
            )}
            {target.bio && <p className="text-slate-300 text-sm leading-relaxed">{target.bio}</p>}

            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {links.map(([label, url]) => (
                  <a
                    key={label}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-950 border border-white/10 hover:border-blue-500/40 text-xs text-slate-200 inline-flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5 text-blue-400" /> {label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
          {/* Full Public Profile Details (face verification photo is never exposed to non-owners) */}
          <div className="mt-4 pt-4 border-t border-white/10 space-y-2 text-xs text-slate-300">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Name</span>
              <span className="font-medium text-white">{target?.full_name || target?.display_name || target?.username}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Username</span>
              <span className="font-mono text-blue-400">@{target?.username}</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Phone</span>
              <span>
                {isFieldHidden(target, 'phone', isOwner) ? (
                  <em className="text-slate-500">Hidden by owner</em>
                ) : (
                  target?.phone || target?.phone_number || '—'
                )}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-400">Website</span>
              <span>
                {isFieldHidden(target, 'website_url', isOwner) ? (
                  <em className="text-slate-500">Hidden by owner</em>
                ) : target?.website_url ? (
                  <a
                    href={target?.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#9cb575] underline break-all"
                  >
                    {target?.website_url}
                  </a>
                ) : (
                  '—'
                )}
              </span>
            </div>

            {target?.created_at && (
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
                <span>Joined</span>
                <span>{new Date(target.created_at).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-white/10 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Posts</h3>
            {isFieldHidden(target, 'posts', isOwner) ? (
              <p className="text-xs italic text-slate-500">Posts hidden by owner.</p>
            ) : userPosts.length === 0 ? (
              <p className="text-xs text-slate-400">
                No posts yet.{' '}
                <Link href="/fast-browser" className="text-[#9cb575] underline">
                  Back to News Feed
                </Link>
              </p>
            ) : (
              <div className="space-y-2">
                {userPosts.map((post: any) => (
                  <Link
                    key={post.id}
                    href={`/fast-browser/news/${encodeURIComponent(post.id)}`}
                    className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5 hover:border-[#9cb575]/50 hover:bg-white/5 transition"
                  >
                    {post.image_url && (
                      <img
                        src={post.image_url}
                        alt={post.title || 'Post attachment'}
                        className="w-16 h-16 shrink-0 object-cover rounded-lg border border-white/10"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      {post.title && (
                        <h4 className="text-xs font-bold text-white truncate">{post.title}</h4>
                      )}
                      {(post.body || post.content || post.summary) && (
                        <p className="text-[11px] text-slate-300 line-clamp-2 leading-snug">
                          {post.body || post.content || post.summary}
                        </p>
                      )}
                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-0.5">
                        <span>
                          {post.created_at ? new Date(post.created_at).toLocaleDateString() : ''}
                        </span>
                        <span className="text-[#9cb575] font-medium">Open →</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {isOwner && target?.id && (
        <ProfilePrivacyEditor
          userId={target.id}
          initialHidden={target.hidden_profile_fields || []}
          onSaved={(nextHidden) =>
            setTarget((prev: any) => ({ ...(prev || {}), hidden_profile_fields: nextHidden }))
          }
        />
      )}
    </main>
  );
}

export default function UserByUsernamePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center text-sm text-slate-400">
          Loading profile...
        </main>
      }
    >
      <UserByUsernameInner />
          <SiteFooter />
      </Suspense>
  );
}
