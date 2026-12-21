'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, LogIn, RefreshCw, Send } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ChatMsg {
  id: string;
  sender_name?: string | null;
  sender_role?: string | null;
  message?: string | null;
  body?: string | null;
  created_at: string;
}

export default function UserMessagesPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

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

  const loadMessages = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/support/thread', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not load messages.');
      setMessages(data.messages || []);
    } catch (e: any) {
      setError(e?.message || 'Error loading messages');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    loadMessages();
    const id = setInterval(() => loadMessages(true), 4000);
    return () => clearInterval(id);
  }, [token]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
      await loadMessages(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to send.');
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#070c06] p-4 text-white">
      <div className="mx-auto flex h-[88vh] max-w-2xl flex-col rounded-2xl border border-[#2b3b24] bg-[#0e170b]">
        <header className="flex items-center justify-between border-b border-[#24321e] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/fast-browser"
              className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-1.5 text-[#dce8cb] hover:border-[#8fb063]"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-bold">Messages — Admin Support</h1>
              <p className="text-[11px] text-[#b7c7a5]">
                Replies from admin appear right here.
              </p>
            </div>
          </div>

          {user && (
            <button
              type="button"
              onClick={() => loadMessages()}
              className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-2 text-[#c8e09e]"
              aria-label="Refresh messages"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </header>

        {!authReady ? (
          <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
            Checking sign-in status...
          </div>
        ) : !user ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm font-semibold">Sign in to view your messages</p>
            <p className="text-xs text-[#b7c7a5]">
              You need an account so admin can reply directly to you.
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
                <p className="py-10 text-center text-xs text-[#9cb575]">
                  No messages yet. Start a conversation with Admin below.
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
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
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
              <div ref={endRef} />
            </div>

            {error && <p className="px-4 pb-1 text-xs text-red-300">{error}</p>}

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2 border-t border-[#24321e] px-3 py-2.5"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message to Admin..."
                className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white focus:border-[#8fb063] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
