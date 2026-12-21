'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageSquarePlus, RefreshCw, Send, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ChatMsg {
  id: string;
  thread_key?: string;
  sender_name?: string | null;
  sender_role?: string | null;
  message?: string | null;
  body?: string | null;
  created_at: string;
}

const STORAGE_KEY = 'aba_support_thread_key';

export default function FloatingContactAdmin() {
  const [open, setOpen] = useState(false);
  const [threadKey, setThreadKey] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('Admin Inquiry');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let saved = '';
    try {
      saved = localStorage.getItem(STORAGE_KEY) || '';
    } catch {}

    supabase.auth
      .getUser()
      .then(({ data }) => {
        const u = data?.user;
        if (u) {
          setUserId(u.id);
          setSenderEmail((prev) => prev || u.email || '');
          setSenderName((prev) => prev || (u.user_metadata?.full_name as string) || '');
          const key = `user:${u.id}`;
          setThreadKey(key);
          try {
            localStorage.setItem(STORAGE_KEY, key);
          } catch {}
        } else {
          const key = saved || `guest:${crypto.randomUUID()}`;
          setThreadKey(key);
          try {
            localStorage.setItem(STORAGE_KEY, key);
          } catch {}
        }
      })
      .catch(() => {
        const key = saved || `guest:${crypto.randomUUID()}`;
        setThreadKey(key);
      });
  }, []);

  const loadThread = async (key = threadKey, silent = false) => {
    if (!key) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/support/thread?threadKey=${encodeURIComponent(key)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!open || !threadKey) return;
    loadThread(threadKey);
    const id = setInterval(() => loadThread(threadKey, true), 4000);
    return () => clearInterval(id);
  }, [open, threadKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || !threadKey || sending) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/support/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadKey,
          userId,
          senderName,
          senderEmail,
          subject,
          message: clean,
          role: 'user',
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send message.');

      setDraft('');
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      } else {
        await loadThread(threadKey, true);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Contact Admin Chat"
        title="Chat with Admin"
        className="fixed bottom-40 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[#8fb063] bg-[#2f3e22] text-[#dce8cb] shadow-xl transition hover:scale-105 hover:bg-[#3f532d]"
      >
        <MessageSquarePlus className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4">
          <div className="flex h-[82vh] max-h-[620px] w-full max-w-md flex-col rounded-2xl border border-[#7d9956] bg-[#0e170b] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#24321e] px-4 py-3">
              <div>
                <h3 className="text-sm font-bold">Chat with Admin</h3>
                <p className="text-[11px] text-[#b7c7a5]">
                  Live support thread — replies appear here.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadThread(threadKey)}
                  className="rounded-lg p-1 text-[#b7c7a5] hover:bg-[#1b2816] hover:text-white"
                  aria-label="Refresh chat"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-[#1b2816] hover:text-white"
                  aria-label="Close chat"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {messages.length === 0 && (
              <div className="grid grid-cols-2 gap-2 border-b border-[#24321e] px-4 py-2.5">
                <input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name"
                  className="rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Topic"
                  className="col-span-2 rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            )}

            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
              {messages.length === 0 && !loading && (
                <p className="text-center text-xs text-[#9cb575] py-8">
                  Start the conversation with admin below.
                </p>
              )}

              {messages.map((m) => {
                const isAdmin = m.sender_role === 'admin';
                const text = m.message ?? m.body ?? '';
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                  >
                    <span className="mb-0.5 text-[10px] text-[#9cb575]">
                      {isAdmin ? 'Admin' : m.sender_name || 'You'}
                    </span>
                    <div
                      className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                        isAdmin
                          ? 'border border-[#3b522c] bg-[#1a2714] text-[#e7f2d8]'
                          : 'bg-[#4d6834] text-white'
                      }`}
                    >
                      {text}
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {error && <p className="px-4 pb-1 text-xs text-red-300">{error}</p>}

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-[#24321e] px-3 py-2.5"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message to admin..."
                className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white focus:border-[#8fb063] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
