'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Heart,
  LogIn,
  Megaphone,
  MessageSquare,
  RefreshCw,
  UserPlus,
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

const FILTERS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'admin_broadcast', label: 'Admin' },
  { key: 'friend_request', label: 'Friends' },
  { key: 'follow_request', label: 'Follows' },
  { key: 'like', label: 'Likes' },
  { key: 'comment', label: 'Comments' },
  { key: 'post_alert', label: 'Post Alerts' },
];

export default function NotificationsPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);

  const [filter, setFilter] = useState('all');
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setToken(data?.session?.access_token ?? null);
      setUser(data?.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setToken(session?.access_token ?? null);
      setUser(session?.user ?? null);
      setAuthReady(true);
    });
    return () => {
      sub?.subscription?.unsubscribe();
    };
  }, []);

  const loadNotifications = async (kind = filter, silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/notifications?kind=${encodeURIComponent(kind)}`, {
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
    loadNotifications(filter);
    const id = setInterval(() => loadNotifications(filter, true), 6000);
    return () => clearInterval(id);
  }, [token, filter]);

  const markRead = async (n: NotificationItem) => {
    if (!token) return;
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: n.id, isBroadcast: n.is_broadcast }),
    });
    await loadNotifications(filter, true);
  };

  const markAllRead = async () => {
    if (!token) return;
    const broadcastIds = items.filter((i) => i.is_broadcast && !i.is_read).map((i) => i.id);
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ all: true, broadcastIds }),
    });
    await loadNotifications(filter, true);
  };

  const renderIcon = (kind: NotificationItem['kind']) => {
    switch (kind) {
      case 'admin_broadcast':
        return <Megaphone className="h-4 w-4 text-[#c8e09e]" />;
      case 'friend_request':
      case 'follow_request':
        return <UserPlus className="h-4 w-4 text-emerald-300" />;
      case 'like':
        return <Heart className="h-4 w-4 text-rose-300" />;
      case 'comment':
        return <MessageSquare className="h-4 w-4 text-sky-300" />;
      default:
        return <Bell className="h-4 w-4 text-amber-300" />;
    }
  };

  const handleSignIn = async () => {
    const redirectTo = typeof window !== 'undefined' ? window.location.href : undefined;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: redirectTo ? { redirectTo } : undefined,
    });
  };

  return (
    <main className="min-h-screen bg-[#070c06] p-3 sm:p-5 text-white">
      <div className="mx-auto max-w-2xl space-y-3">
        <header className="flex items-center justify-between rounded-2xl border border-[#2b3b24] bg-[#0e170b] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/fast-browser"
              className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-1.5 text-[#dce8cb]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-bold">
                Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
              </h1>
              <p className="text-[11px] text-[#b7c7a5]">
                Friends, follows, likes, comments, post alerts & admin pushes
              </p>
            </div>
          </div>

          {user && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-1.5 text-[11px] text-[#c8e09e]"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>Read all</span>
              </button>
              <button
                type="button"
                onClick={() => loadNotifications(filter)}
                className="rounded-xl border border-[#7d9956] bg-[#2f3e22] p-1.5 text-[#dce8cb]"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}
        </header>

        {!authReady ? (
          <div className="rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-8 text-center text-xs text-slate-400">
            Checking account...
          </div>
        ) : !user ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-8 text-center">
            <p className="text-sm font-bold">Sign in to view notifications</p>
            <button
              type="button"
              onClick={handleSignIn}
              className="inline-flex items-center gap-2 rounded-xl bg-[#4d6834] px-4 py-2.5 text-xs font-bold text-white"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in with Google</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    filter === f.key
                      ? 'border border-[#8fb063] bg-[#2f3e22] text-white'
                      : 'border border-[#24321e] bg-[#0e170b] text-[#9cb575]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {items.length === 0 && !loading && (
                <div className="rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-8 text-center text-xs text-[#9cb575]">
                  No notifications yet.
                </div>
              )}

              {items.map((n) => (
                <Link
                  key={n.id}
                  href={n.link_url || '/fast-browser'}
                  onClick={() => markRead(n)}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 transition ${
                    n.is_read
                      ? 'border-[#1d2918] bg-[#0a1108] opacity-80'
                      : 'border-[#7d9956] bg-[#162212]'
                  }`}
                >
                  <div className="mt-0.5 rounded-xl border border-[#2b3b24] bg-[#070c06] p-2">
                    {renderIcon(n.kind)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white">{n.title}</p>
                      {!n.is_read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#8fb063]" />
                      )}
                    </div>
                    {n.body && <p className="mt-0.5 text-xs text-[#c8d8b7]">{n.body}</p>}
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
    </main>
  );
}
