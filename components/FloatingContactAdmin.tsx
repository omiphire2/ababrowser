'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  LogIn,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Send,
  Shield,
  User,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface AdminMsg {
  id: string;
  sender_name?: string | null;
  sender_role?: string | null;
  message?: string | null;
  body?: string | null;
  created_at: string;
}

interface ConvItem {
  peer_id: string;
  username?: string;
  full_name?: string;
  last_message: string;
  last_sender_id?: string;
  last_at: string;
}

interface UserHit {
  id: string;
  username?: string;
  full_name?: string;
}

interface DM {
  id: string;
  sender_id: string;
  recipient_id: string;
  body?: string | null;
  media_url?: string | null;
  media_type?: 'image' | 'video' | 'audio' | null;
  is_deleted?: boolean;
  created_at: string;
}

export default function FloatingContactAdmin() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'admin' | 'friends'>('admin');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  // Admin state
  const [adminMessages, setAdminMessages] = useState<AdminMsg[]>([]);
  const [adminDraft, setAdminDraft] = useState('');

  // Friends DM state
  const [convs, setConvs] = useState<ConvItem[]>([]);
  const [peerId, setPeerId] = useState<string | null>(null);
  const [peerName, setPeerName] = useState('');
  const [dmMessages, setDmMessages] = useState<DM[]>([]);
  const [dmDraft, setDmDraft] = useState('');
  const [friendQuery, setFriendQuery] = useState('');
  const [friendHits, setFriendHits] = useState<UserHit[]>([]);

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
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

  const authHeaders = (): Record<string, string> =>
    token ? { Authorization: `Bearer ${token}` } : {};

  const loadAdminMessages = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/support/thread', {
        headers: authHeaders(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) {
        setAdminMessages(data.messages);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadConvs = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/dm', {
        headers: authHeaders(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.conversations)) {
        setConvs(data.conversations);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const loadDmThread = async (targetPeerId: string, silent = false) => {
    if (!token || !targetPeerId) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`/api/dm?peerId=${encodeURIComponent(targetPeerId)}`, {
        headers: authHeaders(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.messages)) {
        setDmMessages(data.messages);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!open || !token) return;

    if (tab === 'admin') {
      loadAdminMessages();
      const id = setInterval(() => loadAdminMessages(true), 4000);
      return () => clearInterval(id);
    }

    loadConvs();
    if (peerId) loadDmThread(peerId);
    const id = setInterval(() => {
      loadConvs(true);
      if (peerId) loadDmThread(peerId, true);
    }, 4000);
    return () => clearInterval(id);
  }, [open, token, tab, peerId]);

  useEffect(() => {
    const q = friendQuery.trim();
    if (!q || !token) {
      setFriendHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/dm?users=${encodeURIComponent(q)}`, {
        headers: authHeaders(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok) setFriendHits(data.users || []);
    }, 220);
    return () => clearTimeout(timer);
  }, [friendQuery, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [adminMessages.length, dmMessages.length, peerId, tab, open]);

  const handleSignIn = async () => {
    const redirectTo = typeof window !== 'undefined' ? window.location.href : undefined;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: redirectTo ? { redirectTo } : undefined,
    });
  };

  const handleSendAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = adminDraft.trim();
    if (!clean || !token || sending) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/support/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          message: clean,
          senderName: user?.user_metadata?.full_name || user?.email || 'User',
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send message.');
      setAdminDraft('');
      await loadAdminMessages(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to send.');
    } finally {
      setSending(false);
    }
  };

  const handleSendFriendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = dmDraft.trim();
    if (!clean || !token || !peerId || sending) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ recipientId: peerId, body: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send DM.');
      setDmDraft('');
      await Promise.all([loadDmThread(peerId, true), loadConvs(true)]);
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
        aria-label="Open Messages"
        title="Messages"
        className="fixed bottom-40 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[#8fb063] bg-[#2f3e22] text-[#dce8cb] shadow-xl transition hover:scale-105 hover:bg-[#3f532d]"
      >
        <MessageSquarePlus className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3 sm:p-4">
          <div className="flex h-[84vh] max-h-[650px] w-full max-w-md flex-col rounded-2xl border border-[#7d9956] bg-[#0e170b] text-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#24321e] px-4 py-3">
              <div className="flex items-center gap-2">
                {tab === 'friends' && peerId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPeerId(null);
                      setDmMessages([]);
                    }}
                    className="rounded-lg p-1 text-[#b7c7a5] hover:bg-[#1b2816] hover:text-white"
                    aria-label="Back to friends list"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div>
                  <h3 className="text-sm font-bold">
                    {tab === 'admin' ? 'Chat with Admin' : peerId ? peerName || 'Friend' : 'Friends Messages'}
                  </h3>
                  <p className="text-[11px] text-[#b7c7a5]">
                    {tab === 'admin' ? (
                      <Link
                        href="/fast-browser/messages"
                        onClick={() => setOpen(false)}
                        className="text-[#c8e09e] hover:underline"
                      >
                        Open full Messages page →
                      </Link>
                    ) : (
                      <Link
                        href={peerId ? `/fast-browser/chat?peerId=${encodeURIComponent(peerId)}` : '/fast-browser/chat'}
                        onClick={() => setOpen(false)}
                        className="text-[#c8e09e] hover:underline"
                      >
                        Media, edit & delete in full Chat →
                      </Link>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {user && (
                  <button
                    type="button"
                    onClick={() => {
                      if (tab === 'admin') loadAdminMessages();
                      else {
                        loadConvs();
                        if (peerId) loadDmThread(peerId);
                      }
                    }}
                    className="rounded-lg p-1 text-[#b7c7a5] hover:bg-[#1b2816] hover:text-white"
                    aria-label="Refresh"
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-[#1b2816] hover:text-white"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 gap-1.5 border-b border-[#24321e] bg-[#091007] p-2">
              <button
                type="button"
                onClick={() => {
                  setTab('admin');
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                  tab === 'admin'
                    ? 'border border-[#8fb063] bg-[#2f3e22] text-white'
                    : 'text-[#9cb575] hover:bg-[#142010]'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span>Admin</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('friends');
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition ${
                  tab === 'friends'
                    ? 'border border-[#8fb063] bg-[#2f3e22] text-white'
                    : 'text-[#9cb575] hover:bg-[#142010]'
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                <span>Friends ({convs.length})</span>
              </button>
            </div>

            {!user ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm font-semibold text-white">Sign in to use Messages</p>
                <p className="text-xs text-[#b7c7a5]">
                  Message Admin and send/receive chats with your friends.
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
            ) : tab === 'admin' ? (
              <>
                <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
                  {adminMessages.length === 0 && !loading && (
                    <p className="py-8 text-center text-xs text-[#9cb575]">
                      No messages yet. Say hi to Admin below.
                    </p>
                  )}
                  {adminMessages.map((m) => {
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
                  onSubmit={handleSendAdmin}
                  className="flex items-center gap-2 border-t border-[#24321e] px-3 py-2.5"
                >
                  <input
                    value={adminDraft}
                    onChange={(e) => setAdminDraft(e.target.value)}
                    placeholder="Type a message to admin..."
                    className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white focus:border-[#8fb063] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !adminDraft.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </>
            ) : !peerId ? (
              <div className="flex flex-1 flex-col overflow-hidden p-3">
                <div className="mb-2 flex items-center gap-2 rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-2">
                  <Search className="h-3.5 w-3.5 text-[#9cb575]" />
                  <input
                    value={friendQuery}
                    onChange={(e) => setFriendQuery(e.target.value)}
                    placeholder="Search friend (@username) to message..."
                    className="w-full bg-transparent text-xs text-white focus:outline-none"
                  />
                </div>

                {friendHits.length > 0 && (
                  <div className="mb-2 max-h-36 overflow-y-auto rounded-xl border border-[#3b522c] bg-[#0a1208] p-1 space-y-1">
                    {friendHits.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setPeerId(u.id);
                          setPeerName(u.full_name || u.username || 'Friend');
                          setFriendQuery('');
                          setFriendHits([]);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs hover:bg-[#25331b]"
                      >
                        <User className="h-3.5 w-3.5 text-[#c8e09e]" />
                        <span className="truncate font-semibold">
                          {u.full_name || u.username || 'User'}
                        </span>
                        {u.username && (
                          <span className="text-[11px] text-[#9cb575]">@{u.username}</span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-1.5">
                  {convs.length === 0 && !loading && (
                    <p className="py-8 text-center text-xs text-[#9cb575]">
                      No friend messages yet. Search a friend above to send one.
                    </p>
                  )}
                  {convs.map((c) => {
                    const sentByMe = c.last_sender_id === user.id;
                    return (
                      <button
                        key={c.peer_id}
                        type="button"
                        onClick={() => {
                          setPeerId(c.peer_id);
                          setPeerName(c.full_name || c.username || 'Friend');
                        }}
                        className="w-full rounded-xl border border-[#24321e] bg-[#070c06] p-3 text-left transition hover:border-[#8fb063]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-bold text-white">
                            {c.full_name || c.username || 'Friend'}
                          </span>
                          <span className="text-[10px] text-[#9cb575]">
                            {sentByMe ? 'Sent' : 'Received'}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-300">
                          {sentByMe ? 'You: ' : ''}
                          {c.last_message || 'Media'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
                  {dmMessages.length === 0 && !loading && (
                    <p className="py-8 text-center text-xs text-[#9cb575]">
                      Start chatting with {peerName || 'your friend'} below.
                    </p>
                  )}
                  {dmMessages.map((m) => {
                    const mine = m.sender_id === user.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                      >
                        <span className="mb-0.5 text-[10px] text-[#9cb575]">
                          {mine ? 'Sent' : 'Received'}
                        </span>
                        <div
                          className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs leading-relaxed ${
                            mine
                              ? 'bg-[#4d6834] text-white'
                              : 'border border-[#3b522c] bg-[#1a2714] text-[#e7f2d8]'
                          }`}
                        >
                          {m.is_deleted ? (
                            <span className="italic opacity-70">Message deleted</span>
                          ) : (
                            <>
                              {m.media_url && m.media_type === 'image' && (
                                <img
                                  src={m.media_url}
                                  alt="Photo"
                                  className="mb-1 max-h-48 rounded-xl"
                                />
                              )}
                              {m.media_url && m.media_type === 'video' && (
                                <video
                                  src={m.media_url}
                                  controls
                                  className="mb-1 max-h-48 rounded-xl"
                                />
                              )}
                              {m.media_url && m.media_type === 'audio' && (
                                <audio src={m.media_url} controls className="mb-1 max-w-full" />
                              )}
                              {m.body && <p>{m.body}</p>}
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                {error && <p className="px-4 pb-1 text-xs text-red-300">{error}</p>}

                <form
                  onSubmit={handleSendFriendDm}
                  className="flex items-center gap-2 border-t border-[#24321e] px-3 py-2.5"
                >
                  <input
                    value={dmDraft}
                    onChange={(e) => setDmDraft(e.target.value)}
                    placeholder={`Message ${peerName || 'friend'}...`}
                    className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white focus:border-[#8fb063] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !dmDraft.trim()}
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
