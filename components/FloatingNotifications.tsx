'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCheck,
  Heart,
  LogIn,
  Megaphone,
  MessageSquare,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface NotificationItem {
  id: string;
  kind:
    | 'friend_request'
    | 'follow_request'
    | 'like'
    | 'comment'
    | 'post_alert'
    | 'admin_broadcast';
  title: string;
  body?: string | null;
  link_url?: string | null;
  is_broadcast: boolean;
  is_read: boolean;
  created_at: string;
}

export default function FloatingNotifications() {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setToken(data?.session?.access_token ?? null);
      setUser(data?.session?.user ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setToken(session?.access_token ?? null);
      setUser(session?.user ?? null);
    });

    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, []);

  const loadNotifications = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok) {
        setItems(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    loadNotifications(true);
    const id = setInterval(() => loadNotifications(true), open ? 4000 : 12000);
    return () => clearInterval(id);
  }, [token, open]);

  const markRead = async (n: NotificationItem) => {
    if (!token) return;
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: n.id, isBroadcast: n.is_broadcast }),
    });
    await loadNotifications(true);
  };

  const markAllRead = async () => {
    if (!token) return;
    const broadcastIds = items.filter((i) => i.is_broadcast && !i.is_read).map((i) => i.id);
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ all: true, broadcastIds }),
    });
    await loadNotifications(true);
  };

  const handleSignIn = async () => {
    const redirectTo = typeof window !== 'undefined' ? window.location.href : undefined;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: redirectTo ? { redirectTo } : undefined,
    });
  };

  const renderIcon = (kind: NotificationItem['kind']) => {
    switch (kind) {
      case 'admin_broadcast':
        return <Megaphone className="h-3.5 w-3.5 text-[#c8e09e]" />;
      case 'friend_request':
      case 'follow_request':
        return <UserPlus className="h-3.5 w-3.5 text-emerald-300" />;
      case 'like':
        return <Heart className="h-3.5 w-3.5 text-rose-300" />;
      case 'comment':
        return <MessageSquare className="h-3.5 w-3.5 text-sky-300" />;
      default:
        return <Bell className="h-3.5 w-3.5 text-amber-300" />;
    }
  };

  const visibleItems = onlyUnread ? items.filter((i) => !i.is_read) : items;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Notifications"
        title="Notifications"
        className="fixed bottom-56 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[#8fb063] bg-[#2f3e22] text-[#dce8cb] shadow-xl transition hover:scale-105 hover:bg-[#3f532d]"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex min-w-5 h-5 items-center justify-center rounded-full bg-[#9ec26b] px-1 text-[10px] font-extrabold text-[#070c06]">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4">
          <div className="flex h-[78vh] max-h-[600px] w-full max-w-md flex-col rounded-2xl border border-[#7d9956] bg-[#0e170b] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#24321e] px-4 py-3">
              <div>
                <h3 className="text-sm font-bold">
                  Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                </h3>
                <Link
                  href="/fast-browser/notifications"
                  onClick={() => setOpen(false)}
                  className="text-[11px] text-[#c8e09e] hover:underline"
                >
                  Open full Notifications page →
                </Link>
              </div>
              <div className="flex items-center gap-1.5">
                {user && (
                  <>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="rounded-lg p-1.5 text-[#c8e09e] hover:bg-[#1b2816]"
                      title="Mark all read"
                    >
                      <CheckCheck className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => loadNotifications()}
                      className="rounded-lg p-1.5 text-[#b7c7a5] hover:bg-[#1b2816] hover:text-white"
                      aria-label="Refresh notifications"
                    >
                      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-[#1b2816] hover:text-white"
                  aria-label="Close notifications"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {!user ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm font-semibold">Sign in to see notifications</p>
                <p className="text-xs text-[#b7c7a5]">
                  Friend requests, follows, likes, comments, post alerts & admin broadcasts.
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign in with Google</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-1.5 border-b border-[#24321e] bg-[#091007] px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setOnlyUnread(false)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      !onlyUnread
                        ? 'border border-[#8fb063] bg-[#2f3e22] text-white'
                        : 'text-[#9cb575]'
                    }`}
                  >
                    All ({items.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlyUnread(true)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                      onlyUnread
                        ? 'border border-[#8fb063] bg-[#2f3e22] text-white'
                        : 'text-[#9cb575]'
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                </div>

                <div className="flex-1 space-y-2 overflow-y-auto p-3">
                  {visibleItems.length === 0 && !loading && (
                    <p className="py-10 text-center text-xs text-[#9cb575]">
                      {onlyUnread ? 'No unread notifications.' : 'No notifications yet.'}
                    </p>
                  )}

                  {visibleItems.map((n) => (
                    <Link
                      key={n.id}
                      href={n.link_url || '/fast-browser'}
                      onClick={() => {
                        markRead(n);
                        setOpen(false);
                      }}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 transition ${
                        n.is_read
                          ? 'border-[#1d2918] bg-[#070c06] opacity-80'
                          : 'border-[#7d9956] bg-[#162212]'
                      }`}
                    >
                      <div className="mt-0.5 rounded-lg border border-[#2b3b24] bg-[#0e170b] p-1.5">
                        {renderIcon(n.kind)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="break-words text-xs font-bold text-white">{n.title}</p>
                          {!n.is_read && (
                            <span className="h-2 w-2 shrink-0 rounded-full bg-[#9ec26b]" />
                          )}
                        </div>
                        {n.body && <p className="mt-0.5 break-words whitespace-pre-wrap text-xs text-[#c8d8b7]">{n.body}</p>}
                        <p className="mt-1 text-[10px] text-[#9cb575]">
                          {n.is_broadcast ? 'Admin Broadcast · ' : ''}
                          {new Date(n.created_at).toLocaleString()}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
