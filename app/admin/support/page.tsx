'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, RefreshCw, Search, Send, User } from 'lucide-react';
import AdminBroadcastBox from '@/components/AdminBroadcastBox';

interface ThreadSummary {
  thread_key: string;
  user_id?: string | null;
  sender_name: string;
  sender_email: string;
  subject: string;
  last_message: string;
  last_sender_role: string;
  last_at: string;
  unread_count: number;
}

interface UserHit {
  id: string;
  username?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
}

interface ChatMsg {
  id: string;
  sender_name?: string | null;
  sender_role?: string | null;
  message?: string | null;
  body?: string | null;
  created_at: string;
}

export default function AdminSupportPage() {
  const [adminKey, setAdminKey] = useState('');
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [activeName, setActiveName] = useState<string>('');
  const [activeUserId, setActiveUserId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [reply, setReply] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [userHits, setUserHits] = useState<UserHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('aba_admin_support_key') || '';
      if (saved) setAdminKey(saved);
    } catch {}
  }, []);

  const headers: Record<string, string> = adminKey ? { 'x-admin-key': adminKey } : {};

  const loadInbox = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/support/thread?inbox=1', {
        headers,
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load chats');
      const list: ThreadSummary[] = data.threads || [];
      setThreads(list);
      if (!activeKey && list.length > 0) {
        setActiveKey(list[0].thread_key);
        setActiveName(list[0].sender_name || 'User');
        setActiveUserId(list[0].user_id ?? null);
      }
    } catch (e: any) {
      setError(e?.message || 'Error loading chats');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadMessages = async (key: string, silent = false) => {
    if (!key) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(
        `/api/support/thread?admin=1&threadKey=${encodeURIComponent(key)}`,
        { headers, cache: 'no-store' }
      );
      const data = await res.json();
      if (res.ok) setMessages(data.messages || []);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadInbox();
    const id = setInterval(() => loadInbox(true), 5000);
    return () => clearInterval(id);
  }, [adminKey]);

  useEffect(() => {
    if (!activeKey) return;
    loadMessages(activeKey);
    const id = setInterval(() => loadMessages(activeKey, true), 3500);
    return () => clearInterval(id);
  }, [activeKey, adminKey]);

  useEffect(() => {
    const q = userQuery.trim();
    if (!q) {
      setUserHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/support/thread?users=${encodeURIComponent(q)}`, {
          headers,
          cache: 'no-store',
        });
        const data = await res.json();
        if (res.ok) setUserHits(data.users || []);
      } catch {
        setUserHits([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [userQuery, adminKey]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const startChatWithUser = (u: UserHit) => {
    const key = `user:${u.id}`;
    setActiveKey(key);
    setActiveName(u.full_name || u.username || 'User');
    setActiveUserId(u.id);
    setUserQuery('');
    setUserHits([]);
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = reply.trim();
    if (!clean || !activeKey || sending) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/support/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          threadKey: activeKey,
          targetUserId: activeUserId,
          message: clean,
          role: 'admin',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Reply failed');
      setReply('');
      await Promise.all([loadMessages(activeKey, true), loadInbox(true)]);
    } catch (e: any) {
      setError(e?.message || 'Reply failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#070c06] p-3 sm:p-4 text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2b3b24] bg-[#0e170b] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/admin"
              className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-1.5 text-[#dce8cb] hover:border-[#8fb063]"
              aria-label="Back to Admin"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-base font-bold">Admin Support Chat</h1>
              <p className="text-xs text-[#b7c7a5]">
                View user chats or search any user to start texting.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-1.5">
              <KeyRound className="h-3.5 w-3.5 text-[#9cb575]" />
              <input
                type="password"
                value={adminKey}
                onChange={(e) => {
                  setAdminKey(e.target.value);
                  try {
                    localStorage.setItem('aba_admin_support_key', e.target.value);
                  } catch {}
                }}
                placeholder="Admin key (optional)"
                className="w-32 bg-transparent text-xs text-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                loadInbox();
                if (activeKey) loadMessages(activeKey);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-[#7d9956] bg-[#2f3e22] px-3 py-1.5 text-xs font-semibold text-[#dce8cb]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-red-300">{error}</p>}

        <AdminBroadcastBox adminKey={adminKey} />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <aside className="flex max-h-[38vh] md:max-h-[74vh] flex-col rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-2.5">
            <div className="relative mb-2">
              <div className="flex items-center gap-2 rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-2">
                <Search className="h-3.5 w-3.5 text-[#9cb575]" />
                <input
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Message any user (@username)..."
                  className="w-full bg-transparent text-xs text-white focus:outline-none"
                />
              </div>

              {userHits.length > 0 && (
                <div className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-[#3b522c] bg-[#0a1208] p-1 space-y-1">
                  {userHits.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => startChatWithUser(u)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-[#25331b]"
                    >
                      <User className="h-3.5 w-3.5 text-[#c8e09e] shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">
                          {u.full_name || u.username || 'User'}
                        </p>
                        {u.username && (
                          <p className="truncate text-[11px] text-[#9cb575]">@{u.username}</p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-1.5">
              {threads.length === 0 && (
                <p className="p-3 text-xs text-slate-400">
                  No chats yet. Search any user above to message them.
                </p>
              )}
              {threads.map((t) => {
                const selected = t.thread_key === activeKey;
                return (
                  <button
                    key={t.thread_key}
                    type="button"
                    onClick={() => {
                      setActiveKey(t.thread_key);
                      setActiveName(t.sender_name || 'User');
                      setActiveUserId(t.user_id ?? null);
                    }}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      selected
                        ? 'border-[#8fb063] bg-[#25331b]'
                        : 'border-[#1d2918] bg-[#070c06] hover:border-[#4d6834]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-white">
                        {t.sender_name}
                      </span>
                      {t.unread_count > 0 && (
                        <span className="rounded-full bg-[#8fb063] px-1.5 py-0.5 text-[10px] font-bold text-[#070c06]">
                          {t.unread_count}
                        </span>
                      )}
                    </div>
                    {t.sender_email && (
                      <p className="truncate text-[11px] text-[#9cb575]">{t.sender_email}</p>
                    )}
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-300">
                      {t.last_sender_role === 'admin' ? 'You: ' : ''}
                      {t.last_message}
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="flex h-[58vh] md:h-[74vh] flex-col rounded-2xl border border-[#2b3b24] bg-[#0e170b] md:col-span-2">
            <div className="border-b border-[#24321e] px-4 py-3">
              <p className="text-sm font-bold">
                {activeKey ? activeName || 'User' : 'Select a chat or search a user'}
              </p>
              {activeKey && (
                <p className="truncate text-[11px] text-[#9cb575]">{activeKey}</p>
              )}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
              {activeKey && messages.length === 0 && !loading && (
                <p className="py-8 text-center text-xs text-[#9cb575]">
                  No messages yet. Say hello to {activeName || 'this user'} below.
                </p>
              )}
              {messages.map((m) => {
                const isAdmin = m.sender_role === 'admin';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                  >
                    <span className="mb-0.5 text-[10px] text-[#9cb575]">
                      {isAdmin ? 'Admin (You)' : m.sender_name || activeName || 'User'}
                    </span>
                    <div
                      className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        isAdmin
                          ? 'bg-[#4d6834] text-white'
                          : 'border border-[#3b522c] bg-[#1a2714] text-[#e7f2d8]'
                      }`}
                    >
                      {m.message ?? m.body ?? ''}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={handleReply}
              className="flex items-center gap-2 border-t border-[#24321e] px-3 py-2.5"
            >
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                disabled={!activeKey}
                placeholder={activeKey ? `Message ${activeName || 'user'}...` : 'Select a user first'}
                className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white focus:border-[#8fb063] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!activeKey || sending || !reply.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
