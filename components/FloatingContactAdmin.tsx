'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LogIn, MessageSquarePlus, RefreshCw, Send, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ChatMsg {
  id: string;
  sender_name?: string | null;
  sender_role?: string | null;
  message?: string | null;
  body?: string | null;
  created_at: string;
}

export default function FloatingContactAdmin() {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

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

  const loadMessages = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/support/thread', {
        headers: { Authorization: `Bearer ${token}` },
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
    if (!open || !token) return;
    loadMessages();
    const id = setInterval(() => loadMessages(true), 4000);
    return () => clearInterval(id);
  }, [open, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const handleSignIn = async () => {
    const redirectTo = typeof window !== 'undefined' ? window.location.href : undefined;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: redirectTo ? { redirectTo } : undefined,
    });
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean || !token || sending) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/support/thread', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: clean,
          senderName: user?.user_metadata?.full_name || user?.email || 'User',
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send message.');

      setDraft('');
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      } else {
        await loadMessages(true);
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
                  {user ? (
                    <Link
                      href="/fast-browser/messages"
                      onClick={() => setOpen(false)}
                      className="text-[#c8e09e] hover:underline"
                    >
                      Open full Messages page →
                    </Link>
                  ) : (
                    'Sign in required to contact admin.'
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {user && (
                  <button
                    type="button"
                    onClick={() => loadMessages()}
                    className="rounded-lg p-1 text-[#b7c7a5] hover:bg-[#1b2816] hover:text-white"
                    aria-label="Refresh chat"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                )}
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

            {!user ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm font-semibold text-white">Sign in to message Admin</p>
                <p className="text-xs text-[#b7c7a5]">
                  So you can receive admin replies directly in your Messages inbox.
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
                <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
                  {messages.length === 0 && !loading && (
                    <p className="py-8 text-center text-xs text-[#9cb575]">
                      No messages yet. Say hi to Admin below.
                    </p>
                  )}

                  {messages.map((m) => {
                    const isAdmin = m.sender_role === 'admin';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isAdmin ? 'items-start' : 'items-end'}`}
                      >
                        <span className="mb-0.5 text-[10px] text-[#9cb575]">
                          {isAdmin ? 'Admin' : 'You'}
                        </span>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                            isAdmin
                              ? 'border border-[#3b522c] bg-[#1a2714] text-[#e7f2d8]'
                              : 'bg-[#4d6834] text-white'
                          }`}
                        >
                          {m.message ?? m.body ?? ''}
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
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
