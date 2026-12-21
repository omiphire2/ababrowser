'use client';

import { useEffect, useRef, useState } from 'react';
import { KeyRound, RefreshCw, Send } from 'lucide-react';

interface ThreadSummary {
  thread_key: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  last_message: string;
  last_sender_role: string;
  last_at: string;
  unread_count: number;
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
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [reply, setReply] = useState('');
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

  const headers: Record<string, string> = adminKey
    ? { 'x-admin-key': adminKey }
    : {};

  const loadInbox = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/support/thread?inbox=1', {
        headers,
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load inbox');
      const list: ThreadSummary[] = data.threads || [];
      setThreads(list);
      if (!activeKey && list.length > 0) {
        setActiveKey(list[0].thread_key);
      }
    } catch (e: any) {
      setError(e?.message || 'Error loading inbox');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadMessages = async (key: string, silent = false) => {
    if (!key) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/support/thread?threadKey=${encodeURIComponent(key)}`, {
        headers,
        cache: 'no-store',
      });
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
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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

  const activeThread = threads.find((t) => t.thread_key === activeKey);

  return (
    <main className="min-h-screen bg-[#070c06] p-4 text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2b3b24] bg-[#0e170b] px-4 py-3">
          <div>
            <h1 className="text-base font-bold">Admin Support Inbox</h1>
            <p className="text-xs text-[#b7c7a5]">
              View incoming messages and text directly with senders.
            </p>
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
                className="w-36 bg-transparent text-xs text-white focus:outline-none"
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

        <div className="grid h-[74vh] grid-cols-1 gap-3 md:grid-cols-3">
          <aside className="overflow-y-auto rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-2 space-y-1.5">
            {threads.length === 0 && (
              <p className="p-4 text-xs text-slate-400">No support conversations yet.</p>
            )}
            {threads.map((t) => {
              const selected = t.thread_key === activeKey;
              return (
                <button
                  key={t.thread_key}
                  type="button"
                  onClick={() => setActiveKey(t.thread_key)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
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
                  <p className="mt-1 line-clamp-1 text-xs text-slate-300">{t.last_message}</p>
                </button>
              );
            })}
          </aside>

          <section className="flex flex-col rounded-2xl border border-[#2b3b24] bg-[#0e170b] md:col-span-2">
            <div className="border-b border-[#24321e] px-4 py-3">
              <p className="text-sm font-bold">
                {activeThread ? activeThread.sender_name : 'Select a conversation'}
              </p>
              {activeThread && (
                <p className="text-[11px] text-[#9cb575]">
                  {activeThread.sender_email || activeThread.thread_key} · {activeThread.subject}
                </p>
              )}
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
              {messages.map((m) => {
                const isAdmin = m.sender_role === 'admin';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                  >
                    <span className="mb-0.5 text-[10px] text-[#9cb575]">
                      {isAdmin ? 'Admin' : m.sender_name || 'Sender'}
                    </span>
                    <div
                      className={`max-w-[78%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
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
                placeholder={activeKey ? 'Reply to sender...' : 'Select a thread first'}
                className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white focus:border-[#8fb063] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!activeKey || sending || !reply.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Reply</span>
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
