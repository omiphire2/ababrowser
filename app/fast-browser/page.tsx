'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import {
  Calendar,
  MapPin,
  PlusCircle,
  Newspaper,
  Sparkles,
  Clock,
  Trash2,
  BadgeCheck,
  AlertCircle,
  Images,
  ChevronRight,
  Video,
  Share2,
  Check,
} from 'lucide-react';

function AuthorAvatar({
  profile,
  fallbackName,
  size = 'md',
}: {
  profile: any;
  fallbackName?: string;
  size?: 'sm' | 'md';
}) {
  const label = (profile?.username || profile?.full_name || fallbackName || 'A')
    .trim()
    .charAt(0)
    .toUpperCase();

  const dims = size === 'md' ? 'w-9 h-9 sm:w-10 sm:h-10 text-sm' : 'w-5 h-5 text-[10px]';

  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt={profile?.username || fallbackName || 'Poster'}
        className={`${dims} rounded-full object-cover ring-2 ring-[#9bb572]/80 bg-[#141f12] shrink-0`}
      />
    );
  }

  return (
    <span
      className={`${dims} rounded-full bg-[#1a2416] text-white ring-2 ring-[#6e874c]/70 font-bold inline-flex items-center justify-center shrink-0`}
    >
      {label}
    </span>
  );
}

function ChannelFeedRow({
  item,
  profilesMap,
  userId,
  isHighlighted,
  copiedId,
  registerRow,
  onSelect,
  onShare,
  onDelete,
}: {
  item: any;
  profilesMap: Record<string, any>;
  userId: string | null;
  isHighlighted: boolean;
  copiedId: string | null;
  registerRow: (id: string, el: HTMLElement | null) => void;
  onSelect: (id: string) => void;
  onShare: (item: any) => void;
  onDelete: (table: 'news_posts' | 'events', id: string) => void;
}) {
  const id = String(item.id);
  const isVerified = item.status === 'approved';
  const canDelete = Boolean(userId && userId === item.author_id);
  const authorProf = item.author_id ? profilesMap[item.author_id] : null;
  const photoCount = Math.max(
    Array.isArray(item.gallery_urls) ? item.gallery_urls.length : 0,
    item.image_url ? 1 : 0
  );
  const authorLabel = authorProf?.username
    ? `@${authorProf.username}`
    : authorProf?.full_name || item.author_name || 'Community';
  const profileHref = item.author_id
    ? authorProf?.username
      ? `/fast-browser/u/${authorProf.username}`
      : `/fast-browser/u/id/${item.author_id}`
    : null;
  const isCopied = copiedId === id;

  return (
    <article
      ref={(el) => registerRow(id, el)}
      data-feed-id={id}
      onClick={() => onSelect(id)}
      style={{ overflowAnchor: 'none' }}
      className={`group rounded-2xl border transition-all duration-200 overflow-hidden ${
        isHighlighted
          ? 'bg-[#131e12] border-[#a9c47e] shadow-2xl shadow-black/80 p-3.5 space-y-3 ring-1 ring-[#a9c47e]/50'
          : 'bg-[#080d07] border-[#24321e] hover:border-[#4b6138] p-3 flex items-start gap-3'
      }`}
    >
      <Link
        href={`/fast-browser/news/${item.id}`}
        className={`relative block rounded-xl overflow-hidden bg-black border shrink-0 transition-all duration-200 ${
          isHighlighted
            ? 'w-full h-56 sm:h-72 border-[#a9c47e]/80'
            : 'w-24 h-16 sm:w-28 sm:h-20 border-[#2b3b24] flex items-center justify-center'
        }`}
      >
        {item.video_url ? (
          <>
            <video
              src={item.video_url}
              muted
              playsInline
              preload="metadata"
              className="w-full h-full object-cover"
            />
            <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/85 text-[10px] font-semibold text-white border border-white/20">
              <Video className="w-3 h-3" /> Clip
            </span>
          </>
        ) : item.image_url ? (
          <>
            <img
              src={item.image_url}
              alt={item.title}
              className="w-full h-full object-cover"
            />
            {photoCount > 1 && (
              <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/85 text-[10px] font-semibold text-white border border-white/20">
                <Images className="w-3 h-3" /> {photoCount}
              </span>
            )}
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Newspaper className="w-5 h-5 text-[#697e4e]" />
          </div>
        )}
      </Link>

      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {profileHref ? (
              <Link href={profileHref} onClick={(e) => e.stopPropagation()} className="shrink-0">
                <AuthorAvatar profile={authorProf} fallbackName={item.author_name} size="md" />
              </Link>
            ) : (
              <AuthorAvatar profile={authorProf} fallbackName={item.author_name} size="md" />
            )}

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                {profileHref ? (
                  <Link
                    href={profileHref}
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs sm:text-sm font-bold text-white hover:underline truncate"
                  >
                    {authorLabel}
                  </Link>
                ) : (
                  <span className="text-xs sm:text-sm font-bold text-white truncate">{authorLabel}</span>
                )}
                {isVerified ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#a7c47b] font-medium shrink-0">
                    <BadgeCheck className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-[#d9c27b] font-medium shrink-0">
                    <AlertCircle className="w-3 h-3" /> Unverified
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#b4c2a3] inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onShare(item);
            }}
            aria-label="Share news"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#142012] hover:bg-[#20321d] border border-[#5a7341]/70 text-[11px] font-semibold text-white shrink-0 transition"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-[#b5cf8a]" /> : <Share2 className="w-3.5 h-3.5 text-[#b5cf8a]" />}
            <span>{isCopied ? 'Copied' : 'Share'}</span>
          </button>
        </div>

        <Link href={`/fast-browser/news/${item.id}`} className="block">
          <h3
            className={`leading-snug ${
              isHighlighted
                ? 'text-base sm:text-lg font-extrabold text-white'
                : 'text-[13px] sm:text-sm font-bold text-white/95 line-clamp-2'
            }`}
          >
            {item.title}
          </h3>
        </Link>

        {isHighlighted && item.content && (
          <p className="text-xs sm:text-sm text-[#dce5d1] line-clamp-3 leading-relaxed">
            {item.content}
          </p>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2 min-w-0 text-[11px] text-[#b4c2a3]">
            {item.location && (
              <span className="inline-flex items-center gap-0.5 text-[#c5d9a3] truncate">
                <MapPin className="w-3 h-3 shrink-0" /> {item.location}
              </span>
            )}
            <Link
              href={`/fast-browser/news/${item.id}`}
              className="text-white hover:text-[#c8de9f] inline-flex items-center gap-0.5 font-medium shrink-0"
            >
              Read <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {canDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete('news_posts', item.id);
              }}
              className="text-[#f29b9b] hover:text-white text-[11px] inline-flex items-center gap-0.5 shrink-0"
            >
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function FastBrowserPage() {
  const [settings, setSettings] = useState<any>(null);
  const [news, setNews] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<Record<string, any>>({});
  const [user, setUser] = useState<any>(null);
  const [msg, setMsg] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const rowElsRef = useRef>(new Map());
  const rafRef = useRef<number | null>(null);
  const lastScrollYRef = useRef<number>(0);

  const registerRow = useCallback((id: string, el: HTMLElement | null) => {
    if (el) rowElsRef.current.set(id, el);
    else rowElsRef.current.delete(id);
  }, []);

  async function loadAll() {
    const [{ data: s }, { data: n }, { data: e }, { data: u }] = await Promise.all([
      supabase.from('site_settings').select('*').eq('id', 1).single(),
      supabase.from('news_posts').select('*').in('status', ['pending', 'approved']).order('created_at', { ascending: false }),
      supabase.from('events').select('*').in('status', ['pending', 'approved']).order('event_date', { ascending: true }),
      supabase.auth.getUser(),
    ]);
    setSettings(s);
    setNews(n || []);
    setEvents(e || []);
    setUser(u.user || null);

    const ids = new Set<string>();
    (n || []).forEach((x) => x.author_id && ids.add(x.author_id));
    (e || []).forEach((x) => x.author_id && ids.add(x.author_id));
    if (ids.size > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .in('id', Array.from(ids));
      setProfilesMap(Object.fromEntries((profs || []).map((p) => [p.id, p])));
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY || 0;

    const pickDirectionalHighlight = () => {
      rafRef.current = null;
      const vh = window.innerHeight || 800;
      const currentY = window.scrollY || 0;
      const delta = currentY - lastScrollYRef.current;
      lastScrollYRef.current = currentY;

      // Directional reading line: slightly lower when scrolling forward, higher when scrolling backward
      const targetY =
        delta > 2 ? vh * 0.56 : delta < -2 ? vh * 0.30 : vh * 0.44;

      const orderedIds = news.map((n) => String(n.id));
      let bestId: string | null = null;
      let bestScore = Infinity;

      orderedIds.forEach((id, idx) => {
        const el = rowElsRef.current.get(id);
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 72 || rect.top > vh - 56) return;

        const rowCenter = rect.top + rect.height * 0.5;
        const dist = Math.abs(rowCenter - targetY);
        // Tiny directional tie-breaker so forward scrolls step to the next card and backward scrolls step back
        const dirBias = delta > 2 ? -idx * 2 : delta < -2 ? idx * 2 : 0;
        const score = dist + dirBias;
        if (score < bestScore) {
          bestScore = score;
          bestId = id;
        }
      });

      if (bestId) {
        setHighlightedId((prev) => (prev === bestId ? prev : bestId));
      }
    };

    const schedule = () => {
      if (rafRef.current == null) {
        rafRef.current = window.requestAnimationFrame(pickDirectionalHighlight);
      }
    };

    const initTimer = window.setTimeout(pickDirectionalHighlight, 100);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('touchmove', schedule, { passive: true });
    window.addEventListener('scrollend', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });

    return () => {
      window.clearTimeout(initTimer);
      if (rafRef.current != null) window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('touchmove', schedule);
      window.removeEventListener('scrollend', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [news]);

  async function handleShare(item: any) {
    const shareUrl = `${window.location.origin}/fast-browser/news/${item.id}`;
    const shareData = {
      title: item.title || 'ABA Browser News',
      text: item.title || 'Check out this news story on ABA Browser',
      url: shareUrl,
    };

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share(shareData);
        return;
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(String(item.id));
      setMsg('News link copied to clipboard.');
      window.setTimeout(() => setCopiedId((prev) => (prev === String(item.id) ? null : prev)), 2000);
    } catch {
      setMsg(`Share link: ${shareUrl}`);
    }
  }

  async function handleDelete(table: 'news_posts' | 'events', id: string) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) setMsg(error.message);
    else {
      setMsg('Post deleted.');
      loadAll();
    }
  }

  return (
    <main className="min-h-screen bg-[#050805] text-white pb-24 sm:pb-12">
      <header className="sticky top-0 z-20 bg-[#050805]/92 backdrop-blur-xl border-b border-[#24321e]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            {settings?.logo_url ? (
              <img src={settings.logo_url} alt="Logo" className="h-9 w-9 rounded-xl object-contain bg-[#10180e] p-0.5 ring-1 ring-[#5e7343]/50" />
            ) : (
              <div className="h-9 w-9 rounded-xl bg-[#27361f] border border-[#6e854e]/60 flex items-center justify-center text-xs font-extrabold text-white">
                AB
              </div>
            )}
            <div className="truncate">
              <span className="font-bold text-base sm:text-lg tracking-tight block leading-tight text-white">
                {settings?.site_name || 'ABA Browser'}
              </span>
              <span className="text-[11px] text-[#9fb879] font-medium block leading-none">Fast Feed</span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/fast-browser/profile"
              className="inline-flex items-center gap-1.5 bg-[#0e150c] hover:bg-[#182315] border border-[#3c4f31] transition text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl text-white"
            >
              Profile
            </Link>
            <Link
              href="/fast-browser/submit"
              className="hidden sm:inline-flex items-center gap-1.5 bg-[#465c32] hover:bg-[#56703e] active:scale-[0.98] transition text-sm font-semibold px-4 py-2 rounded-xl border border-[#8ba366]/50 text-white"
            >
              <PlusCircle className="w-4 h-4" /> Post News / Event
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {msg && <div className="bg-[#141f12] border border-[#68804a]/60 text-white px-4 py-2 rounded-xl text-sm">{msg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
          <section className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2 text-white">
                <Newspaper className="w-4 h-4 text-[#9cb575]" /> News Feed
              </h2>
              <span className="text-xs text-[#b4c2a3] font-medium">{news.length} {news.length === 1 ? 'story' : 'stories'}</span>
            </div>

            {!news.length && (
              <div className="bg-[#080d07] border border-[#24321e] rounded-3xl p-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-[#9cb575] mx-auto" />
                <p className="text-white font-medium">No news yet</p>
                <p className="text-[#b4c2a3] text-sm">Sign in with Gmail to share the first story.</p>
              </div>
            )}

            <div className="space-y-2.5">
              {news.map((item) => (
                <ChannelFeedRow
                  key={item.id}
                  item={item}
                  profilesMap={profilesMap}
                  userId={user?.id || null}
                  isHighlighted={highlightedId === String(item.id)}
                  copiedId={copiedId}
                  registerRow={registerRow}
                  onSelect={setHighlightedId}
                  onShare={handleShare}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </section>

          <aside id="events" className="space-y-4 scroll-mt-20">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2 text-white">
                <Calendar className="w-4 h-4 text-[#9cb575]" /> Occasions
              </h2>
              <span className="text-xs text-[#b4c2a3] font-medium">{events.length} upcoming</span>
            </div>

            {!events.length && (
              <div className="bg-[#080d07] border border-[#24321e] rounded-3xl p-6 text-center text-sm text-[#b4c2a3]">
                No upcoming occasions posted yet.
              </div>
            )}

            <div className="space-y-3">
              {events.map((ev) => {
                const isVerified = ev.status === 'approved';
                const canDelete = Boolean(user && user.id === ev.author_id);
                const orgProf = ev.author_id ? profilesMap[ev.author_id] : null;
                return (
                  <div key={ev.id} className="bg-[#080d07] border border-[#24321e] rounded-2xl overflow-hidden shadow-lg shadow-black/50">
                    {ev.video_url ? (
                      <div className="bg-black">
                        <video src={ev.video_url} controls playsInline className="w-full max-h-44 object-contain" />
                      </div>
                    ) : (
                      ev.image_url && (
                        <div className="h-32 w-full overflow-hidden bg-black">
                          <img src={ev.image_url} alt={ev.title} className="w-full h-full object-cover" />
                        </div>
                      )
                    )}
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-[#24331d] text-[#c3db9c] border border-[#6e874c]/50 font-medium">
                            <BadgeCheck className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-[#292412] text-[#e6cf85] border border-[#8f7a38]/50 font-medium">
                            <AlertCircle className="w-3 h-3" /> Unverified
                          </span>
                        )}
                        {canDelete && (
                          <button onClick={() => handleDelete('events', ev.id)} className="text-[#f29b9b] hover:text-white text-xs inline-flex items-center gap-1">
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </div>
                      <h3 className="font-bold text-sm leading-snug text-white">{ev.title}</h3>
                      {ev.author_id && (
                        <Link
                          href={orgProf?.username ? `/fast-browser/u/${orgProf.username}` : `/fast-browser/u/id/${ev.author_id}`}
                          className="inline-flex items-center gap-2 text-xs text-white hover:underline"
                        >
                          <AuthorAvatar profile={orgProf} fallbackName={ev.author_name} size="sm" />
                          <span>{orgProf?.username ? `@${orgProf.username}` : 'View Profile'}</span>
                        </Link>
                      )}
                      <p className="text-[#d6e0ca] text-xs leading-relaxed line-clamp-2">{ev.description}</p>
                      <div className="pt-2 space-y-1 border-t border-[#24321e] text-[11px] text-[#b4c2a3]">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#9cb575] shrink-0" /> <span className="truncate">{ev.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#9cb575] shrink-0" /> <span>{new Date(ev.event_date).toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>

      <div className="fixed bottom-5 inset-x-0 flex justify-center sm:hidden z-30 pointer-events-none px-4">
        <Link
          href="/fast-browser/submit"
          className="pointer-events-auto inline-flex items-center gap-2 bg-[#3d522b] hover:bg-[#4e6937] active:scale-95 transition text-white font-semibold text-sm px-6 py-3.5 rounded-full shadow-2xl shadow-black/80 border border-[#9cb575]/60"
        >
          <PlusCircle className="w-5 h-5" /> Post News or Event
        </Link>
      </div>
    </main>
  );
}
