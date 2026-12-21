'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Image as ImageIcon,
  LogIn,
  Mic,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Trash2,
  User,
  Video,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ConvItem {
  peer_id: string;
  username?: string;
  full_name?: string;
  last_message: string;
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
  is_edited?: boolean;
  is_deleted?: boolean;
  created_at: string;
}

export default function FriendsChatPage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [authReady, setAuthReady] = useState(false);

  const [convs, setConvs] = useState<ConvItem[]>([]);
  const [peerId, setPeerId] = useState<string | null>(null);
  const [peerName, setPeerName] = useState('');
  const [messages, setMessages] = useState<DM[]>([]);

  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<UserHit[]>([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);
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

  const authHeaders = (): Record<string, string> =>
    token ? { Authorization: `Bearer ${token}` } : {};

  const loadConvs = async () => {
    if (!token) return;
    const res = await fetch('/api/dm', { headers: authHeaders(), cache: 'no-store' });
    const data = await res.json();
    if (res.ok && Array.isArray(data.conversations)) {
      setConvs(data.conversations);
      if (!peerId && data.conversations.length > 0) {
        setPeerId(data.conversations[0].peer_id);
        setPeerName(data.conversations[0].full_name || data.conversations[0].username || 'Friend');
      }
    }
  };

  const loadMessages = async (target = peerId) => {
    if (!token || !target) return;
    const res = await fetch(`/api/dm?peerId=${encodeURIComponent(target)}`, {
      headers: authHeaders(),
      cache: 'no-store',
    });
    const data = await res.json();
    if (res.ok) setMessages(data.messages || []);
  };

  useEffect(() => {
    if (!token) return;
    loadConvs();
    const id = setInterval(loadConvs, 5000);
    return () => clearInterval(id);
  }, [token]);

  useEffect(() => {
    if (!token || !peerId) return;
    loadMessages(peerId);
    const id = setInterval(() => loadMessages(peerId), 3000);
    return () => clearInterval(id);
  }, [token, peerId]);

  useEffect(() => {
    const q = query.trim();
    if (!q || !token) {
      setHits([]);
      return;
    }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/dm?users=${encodeURIComponent(q)}`, {
        headers: authHeaders(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok) setHits(data.users || []);
    }, 220);
    return () => clearTimeout(t);
  }, [query, token]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSignIn = async () => {
    const redirectTo = typeof window !== 'undefined' ? window.location.href : undefined;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: redirectTo ? { redirectTo } : undefined,
    });
  };

  const sendMessage = async (payload: {
    body?: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video' | 'audio';
  }) => {
    if (!peerId || !token) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/dm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ recipientId: peerId, ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Send failed');
      setDraft('');
      await Promise.all([loadMessages(peerId), loadConvs()]);
    } catch (e: any) {
      setError(e?.message || 'Send failed');
    } finally {
      setSending(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user || !peerId) return;

    const mime = file.type || '';
    const mediaType: 'image' | 'video' | 'audio' = mime.startsWith('video/')
      ? 'video'
      : mime.startsWith('audio/')
        ? 'audio'
        : 'image';

    setUploading(true);
    setError(null);
    try {
      const ext = file.name.split('.').pop() || 'bin';
      const path = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('chat-media')
        .upload(path, file, { upsert: false, contentType: mime || undefined });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from('chat-media').getPublicUrl(path);
      await sendMessage({ mediaUrl: pub.publicUrl, mediaType });
    } catch (err: any) {
      setError(err?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleEditSave = async (id: string) => {
    const clean = editDraft.trim();
    if (!clean || !token) return;
    const res = await fetch('/api/dm', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ id, body: clean }),
    });
    if (res.ok) {
      setEditingId(null);
      setEditDraft('');
      await loadMessages(peerId);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/dm?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: authHeaders(),
    });
    if (res.ok) await loadMessages(peerId);
  };

  const pickAccept = (accept: string) => {
    if (!fileRef.current) return;
    fileRef.current.accept = accept;
    fileRef.current.click();
  };

  if (!authReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070c06] text-xs text-slate-400">
        Loading chat...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#070c06] p-6 text-center text-white">
        <h1 className="text-base font-bold">Friends Chat</h1>
        <p className="text-xs text-[#b7c7a5]">Sign in to message friends with text, photos, video, and audio.</p>
        <button
          type="button"
          onClick={handleSignIn}
          className="inline-flex items-center gap-2 rounded-xl bg-[#4d6834] px-4 py-2.5 text-xs font-bold text-white"
        >
          <LogIn className="h-4 w-4" />
          <span>Sign in with Google</span>
        </button>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#070c06] p-3 sm:p-4 text-white">
      <input ref={fileRef} type="file" className="hidden" onChange={handleFileChange} />

      <div className="mx-auto flex max-w-5xl flex-col gap-3">
        <header className="flex items-center justify-between rounded-2xl border border-[#2b3b24] bg-[#0e170b] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Link
              href="/fast-browser"
              className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-1.5 text-[#dce8cb]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-sm font-bold">Friends Chat</h1>
              <p className="text-[11px] text-[#b7c7a5]">Send text, photos, videos & audio</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/fast-browser/messages"
              className="rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-1.5 text-[11px] text-[#c8e09e]"
            >
              Admin Support
            </Link>
            <button
              type="button"
              onClick={() => {
                loadConvs();
                if (peerId) loadMessages(peerId);
              }}
              className="rounded-xl border border-[#7d9956] bg-[#2f3e22] p-1.5 text-[#dce8cb]"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </header>

        {error && <p className="text-xs text-red-300">{error}</p>}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <aside className="flex max-h-[36vh] md:max-h-[75vh] flex-col rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-2.5">
            <div className="mb-2 flex items-center gap-2 rounded-xl border border-[#2b3b24] bg-[#070c06] px-2.5 py-2">
              <Search className="h-3.5 w-3.5 text-[#9cb575]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find friend (@username)..."
                className="w-full bg-transparent text-xs text-white focus:outline-none"
              />
            </div>

            {hits.length > 0 && (
              <div className="mb-2 max-h-40 overflow-y-auto rounded-xl border border-[#3b522c] bg-[#0a1208] p-1 space-y-1">
                {hits.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setPeerId(u.id);
                      setPeerName(u.full_name || u.username || 'Friend');
                      setQuery('');
                      setHits([]);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[#25331b]"
                  >
                    <User className="h-3.5 w-3.5 text-[#c8e09e]" />
                    <span className="truncate font-semibold">{u.full_name || u.username}</span>
                    {u.username && <span className="text-[11px] text-[#9cb575]">@{u.username}</span>}
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-1.5">
              {convs.length === 0 && (
                <p className="p-3 text-xs text-slate-400">Search a friend above to start chatting.</p>
              )}
              {convs.map((c) => (
                <button
                  key={c.peer_id}
                  type="button"
                  onClick={() => {
                    setPeerId(c.peer_id);
                    setPeerName(c.full_name || c.username || 'Friend');
                  }}
                  className={`w-full rounded-xl border p-2.5 text-left ${
                    peerId === c.peer_id
                      ? 'border-[#8fb063] bg-[#25331b]'
                      : 'border-[#1d2918] bg-[#070c06]'
                  }`}
                >
                  <p className="truncate text-xs font-bold">{c.full_name || c.username || 'Friend'}</p>
                  <p className="truncate text-[11px] text-slate-300">{c.last_message}</p>
                </button>
              ))}
            </div>
          </aside>

          <section className="flex h-[58vh] md:h-[75vh] flex-col rounded-2xl border border-[#2b3b24] bg-[#0e170b] md:col-span-2">
            <div className="border-b border-[#24321e] px-4 py-3">
              <p className="text-sm font-bold">{peerId ? peerName : 'Select a friend to chat'}</p>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
              {messages.map((m) => {
                const mine = m.sender_id === user.id;
                const isEditing = editingId === m.id;
                return (
                  <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs ${
                        mine
                          ? 'bg-[#4d6834] text-white'
                          : 'border border-[#3b522c] bg-[#1a2714] text-[#e7f2d8]'
                      }`}
                    >
                      {m.is_deleted ? (
                        <span className="italic opacity-70">Message deleted</span>
                      ) : isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="rounded-lg bg-[#070c06] px-2 py-1 text-xs text-white"
                          />
                          <button type="button" onClick={() => handleEditSave(m.id)}>
                            <Check className="h-3.5 w-3.5 text-[#c8e09e]" />
                          </button>
                          <button type="button" onClick={() => setEditingId(null)}>
                            <X className="h-3.5 w-3.5 text-slate-300" />
                          </button>
                        </div>
                      ) : (
                        <>
                          {m.media_url && m.media_type === 'image' && (
                            <img src={m.media_url} alt="Photo" className="mb-1 max-h-60 rounded-xl" />
                          )}
                          {m.media_url && m.media_type === 'video' && (
                            <video src={m.media_url} controls className="mb-1 max-h-60 rounded-xl" />
                          )}
                          {m.media_url && m.media_type === 'audio' && (
                            <audio src={m.media_url} controls className="mb-1 max-w-full" />
                          )}
                          {m.body && <p className="leading-relaxed">{m.body}</p>}
                          {m.is_edited && <span className="text-[10px] opacity-70"> (edited)</span>}
                        </>
                      )}
                    </div>

                    {mine && !m.is_deleted && !isEditing && (
                      <div className="mt-0.5 flex items-center gap-2 px-1 text-[10px] text-[#9cb575]">
                        {m.body && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(m.id);
                              setEditDraft(m.body || '');
                            }}
                            className="inline-flex items-center gap-0.5 hover:text-white"
                          >
                            <Pencil className="h-2.5 w-2.5" /> Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(m.id)}
                          className="inline-flex items-center gap-0.5 text-red-300 hover:text-red-200"
                        >
                          <Trash2 className="h-2.5 w-2.5" /> Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (draft.trim()) sendMessage({ body: draft.trim() });
              }}
              className="flex items-center gap-1.5 border-t border-[#24321e] px-3 py-2.5"
            >
              <button
                type="button"
                disabled={!peerId || uploading}
                onClick={() => pickAccept('image/*')}
                title="Send image"
                className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-2 text-[#c8e09e] disabled:opacity-40"
              >
                <ImageIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!peerId || uploading}
                onClick={() => pickAccept('video/*')}
                title="Send video"
                className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-2 text-[#c8e09e] disabled:opacity-40"
              >
                <Video className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={!peerId || uploading}
                onClick={() => pickAccept('audio/*')}
                title="Send audio"
                className="rounded-xl border border-[#2b3b24] bg-[#070c06] p-2 text-[#c8e09e] disabled:opacity-40"
              >
                <Mic className="h-4 w-4" />
              </button>

              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={!peerId}
                placeholder={uploading ? 'Uploading media...' : peerId ? 'Message friend...' : 'Pick a friend first'}
                className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white focus:border-[#8fb063] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!peerId || sending || uploading || !draft.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-[#4d6834] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
