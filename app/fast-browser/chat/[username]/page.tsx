'use client';

import SiteFooter from '@/components/SiteFooter';
import BrandLogo from '@/components/BrandLogo';
import { Suspense } from 'react';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ImagePlus, Send, Video, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const REACTIONS = [
  { key: 'like', emoji: '👍' },
  { key: 'love', emoji: '❤️' },
  { key: 'laugh', emoji: '😂' },
  { key: 'fire', emoji: '🔥' },
  { key: 'clap', emoji: '👏' },
];

function ChatPageInner() {
  const params = useParams<{ username: string }>();
  const usernameParam = decodeURIComponent(params?.username || '');

  const [meId, setMeId] = useState<string | null>(null);
  const [friend, setFriend] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [reactions, setReactions] = useState<Array<{ message_id: string; user_id: string; reaction: string }>>([]);
  const [body, setBody] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<'image' | 'video' | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  async function loadReactions(msgIds: string[]) {
    if (msgIds.length === 0) {
      setReactions([]);
      return;
    }
    const { data } = await supabase
      .from('friend_message_reactions')
      .select('message_id, user_id, reaction')
      .in('message_id', msgIds);
    setReactions(Array.isArray(data) ? data : []);
  }

  async function loadMessages(uid: string, fid: string) {
    const { data, error } = await supabase
      .from('friend_messages')
      .select('*')
      .or(`and(sender_id.eq.${uid},recipient_id.eq.${fid}),and(sender_id.eq.${fid},recipient_id.eq.${uid})`)
      .order('created_at', { ascending: true })
      .limit(200);

    if (error) {
      setErrorMsg(error.message);
      return;
    }
    const list = Array.isArray(data) ? data : [];
    setMessages(list);
    await loadReactions(list.map((m) => m.id));
  }

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setErrorMsg(null);
      const { data: auth } = await supabase.auth.getUser();
      const uid = auth?.user?.id || null;
      if (!uid) {
        if (active) {
          setErrorMsg('Sign in to message friends.');
          setLoading(false);
        }
        return;
      }
      setMeId(uid);

      const { data: prof } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .eq('username', usernameParam)
        .maybeSingle();

      if (!prof) {
        if (active) {
          setErrorMsg('User not found.');
          setLoading(false);
        }
        return;
      }
      setFriend(prof);

      const { data: isFriend } = await supabase.rpc('are_friends', { a: uid, b: prof.id });
      if (isFriend === false) {
        if (active) {
          setErrorMsg('You can only message accepted friends.');
          setLoading(false);
        }
        return;
      }

      await loadMessages(uid, prof.id);
      if (active) setLoading(false);
    }
    init();
    return () => {
      active = false;
    };
  }, [usernameParam]);

  useEffect(() => {
    if (!meId || !friend?.id) return;
    const channel = supabase
      .channel(`dm-${[meId, friend.id].sort().join('-')}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friend_messages' },
        () => {
          loadMessages(meId, friend.id);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'friend_message_reactions' },
        () => {
          loadMessages(meId, friend.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [meId, friend?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  function handlePickMedia(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const kind: 'image' | 'video' | null = file.type.startsWith('video/')
      ? 'video'
      : file.type.startsWith('image/')
      ? 'image'
      : null;
    if (!kind) {
      setErrorMsg('Only photo or video files are supported.');
      return;
    }
    setErrorMsg(null);
    setMediaFile(file);
    setMediaKind(kind);
    setMediaPreview(URL.createObjectURL(file));
  }

  function clearMedia() {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    setMediaKind(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!meId || !friend?.id) return;
    const trimmed = body.trim();
    if (!trimmed && !mediaFile) return;

    setSending(true);
    setErrorMsg(null);
    try {
      let mediaUrl: string | null = null;
      let mediaName: string | null = null;

      if (mediaFile && mediaKind) {
        const ext = (mediaFile.name.split('.').pop() || (mediaKind === 'video' ? 'mp4' : 'jpg')).toLowerCase();
        const path = `${meId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: upErr } = await supabase.storage.from('chat-media').upload(path, mediaFile, {
          contentType: mediaFile.type,
          upsert: false,
        });
        if (upErr) {
          setErrorMsg(upErr.message);
          return;
        }
        const { data: pub } = supabase.storage.from('chat-media').getPublicUrl(path);
        mediaUrl = pub.publicUrl;
        mediaName = mediaFile.name;
      }

      const { error } = await supabase.from('friend_messages').insert({
        sender_id: meId,
        recipient_id: friend.id,
        body: trimmed || null,
        media_url: mediaUrl,
        media_type: mediaUrl ? mediaKind : null,
        media_name: mediaName,
      });

      if (error) {
        setErrorMsg(error.message);
        return;
      }

      setBody('');
      clearMedia();
      await loadMessages(meId, friend.id);
    } finally {
      setSending(false);
    }
  }

  async function toggleReaction(messageId: string, reactionKey: string) {
    if (!meId) return;
    const exists = reactions.some((r) => r.message_id === messageId && r.user_id === meId && r.reaction === reactionKey);
    if (exists) {
      await supabase
        .from('friend_message_reactions')
        .delete()
        .eq('message_id', messageId)
        .eq('user_id', meId)
        .eq('reaction', reactionKey);
    } else {
      await supabase
        .from('friend_message_reactions')
        .insert({ message_id: messageId, user_id: meId, reaction: reactionKey });
    }
    if (friend?.id) await loadMessages(meId, friend.id);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col bg-[#060913] text-white">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#060913]/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={`/fast-browser/u/${encodeURIComponent(usernameParam)}`}
            className="rounded-lg border border-white/15 p-1.5 text-slate-200 hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          {friend?.avatar_url && (
            <img
              src={friend.avatar_url}
              alt={friend.full_name || friend.username}
              className="h-9 w-9 rounded-full object-cover border border-white/15"
            />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold">{friend?.full_name || `@${usernameParam}`}</h1>
            <p className="truncate text-[11px] text-slate-400">@{friend?.username || usernameParam}</p>
          </div>
        </div>
      </header>

      <section className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {loading ? (
          <p className="text-xs text-slate-400">Loading messages...</p>
        ) : errorMsg ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
            {errorMsg}
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center text-xs text-slate-500 py-12">
            No messages yet. Say hello or share a photo/video.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.sender_id === meId;
            const msgRx = reactions.filter((r) => r.message_id === m.id);
            return (
              <div key={m.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[82%] rounded-2xl border px-3.5 py-2.5 space-y-2 ${
                    mine
                      ? 'border-[#9cb575]/40 bg-[#9cb575]/15 text-white'
                      : 'border-white/10 bg-slate-900/80 text-slate-100'
                  }`}
                >
                  {m.media_url && m.media_type === 'image' && (
                    <img
                      src={m.media_url}
                      alt={m.media_name || 'Shared photo'}
                      className="max-h-72 w-auto max-w-full rounded-xl object-contain bg-black"
                    />
                  )}
                  {m.media_url && m.media_type === 'video' && (
                    <video
                      src={m.media_url}
                      controls
                      playsInline
                      className="max-h-72 w-full rounded-xl bg-black"
                    />
                  )}
                  {m.body && <p className="text-xs whitespace-pre-line leading-relaxed">{m.body}</p>}
                  <div className="text-[10px] text-slate-400 text-right">
                    {m.created_at ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </div>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {REACTIONS.map((rx) => {
                    const count = msgRx.filter((r) => r.reaction === rx.key).length;
                    const active = Boolean(meId && msgRx.some((r) => r.user_id === meId && r.reaction === rx.key));
                    if (count === 0 && !mine) return null;
                    return (
                      <button
                        key={rx.key}
                        type="button"
                        onClick={() => toggleReaction(m.id, rx.key)}
                        className={`rounded-full border px-1.5 py-0.5 text-[10px] transition ${
                          active
                            ? 'border-[#9cb575] bg-[#9cb575]/20 text-white'
                            : 'border-white/10 bg-slate-950/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        {rx.emoji} {count > 0 ? count : ''}
                      </button>
                    );
                  })}
                  <details className="relative">
                    <summary className="list-none cursor-pointer rounded-full border border-white/10 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-white">
                      + react
                    </summary>
                    <div className="mt-1 flex gap-1 rounded-full border border-white/15 bg-slate-950 px-2 py-1">
                      {REACTIONS.map((rx) => (
                        <button
                          key={rx.key}
                          type="button"
                          onClick={() => toggleReaction(m.id, rx.key)}
                          className="text-xs hover:scale-125 transition"
                        >
                          {rx.emoji}
                        </button>
                      ))}
                    </div>
                  </details>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </section>

      <form onSubmit={handleSend} className="sticky bottom-0 border-t border-white/10 bg-[#060913]/95 p-3 space-y-2">
        {mediaPreview && (
          <div className="flex items-center justify-between rounded-xl border border-white/15 bg-slate-900/80 p-2">
            <div className="flex items-center gap-2 min-w-0">
              {mediaKind === 'video' ? (
                <Video className="h-4 w-4 text-[#9cb575] shrink-0" />
              ) : (
                <ImagePlus className="h-4 w-4 text-[#9cb575] shrink-0" />
              )}
              <span className="truncate text-xs text-slate-200">{mediaFile?.name}</span>
            </div>
            <button type="button" onClick={clearMedia} className="text-slate-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            onChange={handlePickMedia}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach photo or video"
            className="rounded-xl border border-white/15 bg-slate-900 p-2.5 text-slate-200 hover:border-[#9cb575]"
          >
            <ImagePlus className="h-4 w-4" />
          </button>
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Message friend..."
            className="flex-1 rounded-xl border border-white/15 bg-slate-900 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#9cb575] focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || (!body.trim() && !mediaFile)}
            className="rounded-xl bg-[#9cb575] p-2.5 text-slate-950 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </main>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center text-sm text-slate-400">
          Loading chat...
        </main>
      }
    >
      <ChatPageInner />
          <SiteFooter />
      </Suspense>
  );
}
