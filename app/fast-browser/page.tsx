'use client';

import { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';

function ChannelFeedRow({
  item,
  profilesMap,
  userId,
  onDelete,
}: {
  item: any;
  profilesMap: Record<string, any>;
  userId: string | null;
  onDelete: (table: 'news_posts' | 'events', id: string) => void;
}) {
  const rowRef = useRef<HTMLElement | null>(null);
  const [inFocus, setInFocus] = useState(false);

  useEffect(() => {
    const el = rowRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setInFocus(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.55));
      },
      { threshold: [0, 0.55, 0.85], rootMargin: '-14% 0px -14% 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const isVerified = item.status === 'approved';
  const canDelete = Boolean(userId && userId === item.author_id);
  const authorProf = item.author_id ? profilesMap[item.author_id] : null;
  const photoCount = Math.max(
    Array.isArray(item.gallery_urls) ? item.gallery_urls.length : 0,
    item.image_url ? 1 : 0
  );

  return (
    <article
      ref={rowRef}
      className={`group flex items-start gap-3 p-3 rounded-2xl border transition-all duration-300 ${
        inFocus
          ? 'bg-slate-900/95 border-blue-400/50 shadow-lg shadow-blue-950/40'
          : 'bg-slate-900/65 border-white/10 hover:border-white/20'
      }`}
    >
      <Link
        href={`/fast-browser/news/${item.id}`}
        className={`relative shrink-0 w-24 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden bg-slate-950 border transition-all duration-300 flex items-center justify-center ${
          inFocus
            ? 'scale-105 brightness-110 contrast-105 ring-2 ring-blue-400/70 border-blue-300/60'
            : 'scale-100 brightness-90 border-white/10 group-hover:brightness-105'
        }`}
      >
        {item.video_url ? (
          <>
            <video src={item.video_url} muted playsInline preload="metadata" className="w-full h-full object-cover" />
            <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-semibold text-white">
              <Video className="w-2.5 h-2.5" /> Clip
            </span>
          </>
        ) : item.image_url ? (
          <>
            <img src={item.image_url} alt={item.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
            {photoCount > 1 && (
              <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-semibold text-white">
                <Images className="w-2.5 h-2.5" /> {photoCount}
              </span>
            )}
          </>
        ) : (
          <Newspaper className="w-5 h-5 text-slate-500" />
        )}
      </Link>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5 min-w-0">
            {isVerified ? (
              <span className="inline-flex items-center gap-0.5 text-emerald-300 font-medium shrink-0">
                <BadgeCheck className="w-3 h-3" /> Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 text-amber-300 font-medium shrink-0">
                <AlertCircle className="w-3 h-3" /> Unverified
              </span>
            )}
            <span className="truncate">
              {item.author_id ? (
                <Link
                  href={authorProf?.username ? `/fast-browser/u/${authorProf.username}` : `/fast-browser/u/id/${item.author_id}`}
                  className="text-blue-300 hover:underline"
                >
                  {authorProf?.username ? `@${authorProf.username}` : authorProf?.full_name || item.author_name || 'User'}
                </Link>
              ) : (
                item.author_name || 'Community'
              )}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 shrink-0">
            <Clock className="w-3 h-3" />
            {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </div>

        <Link href={`/fast-browser/news/${item.id}`} className="block">
          <h3
            className={`leading-snug line-clamp-2 transition-all duration-300 ${
              inFocus ? 'text-sm sm:text-[15px] font-extrabold text-white' : 'text-[13px] sm:text-sm font-bold text-slate-100'
            }`}
          >
            {item.title}
          </h3>
        </Link>

        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-2 min-w-0 text-[11px] text-slate-400">
            {item.location && (
              <span className="inline-flex items-center gap-0.5 text-emerald-300/90 truncate">
                <MapPin className="w-3 h-3 shrink-0" /> {item.location}
              </span>
            )}
            <Link href={`/fast-browser/news/${item.id}`} className="text-blue-400 hover:text-blue-300 inline-flex items-center gap-0.5 font-medium shrink-0">
              Read <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {canDelete && (
            <button type="button" onClick={() => onDelete('news_posts', item.id)} className="text-red-400 hover:text-red-300 text-[11px] inline-flex items-center gap-0.5 shrink-0">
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

  async function handleDelete(table: 'news_posts' | 'events', id: string) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) setMsg(error.message);
    else {
      setMsg('Post deleted.');
      loadAll();
    }
  }

  return (
    <main className="min-h-screen bg-[#070b14] text-white pb-24 sm:pb-12">
      <header className="sticky top-0 z-20 bg-[#070b14]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            {settings?.logo_url ? (
              <img src={settings.logo_url} alt="Logo" className="h-9 w-9 rounded-xl object-contain bg-white/5 p-0.5 ring-1 ring-white/10" />
            ) : (
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xs font-extrabold shadow-lg shadow-blue-500/20">
                AB
              </div>
            )}
            <div className="truncate">
              <span className="font-bold text-base sm:text-lg tracking-tight block leading-tight">
                {settings?.site_name || 'ABA Browser'}
              </span>
              <span className="text-[11px] text-blue-400 font-medium block leading-none">Fast Feed</span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/fast-browser/profile"
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-white/10 transition text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl"
            >
              Profile
            </Link>
            <Link
              href="/fast-browser/submit"
              className="hidden sm:inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 active:scale-[0.98] transition text-sm font-semibold px-4 py-2 rounded-xl shadow-lg shadow-blue-600/25"
            >
              <PlusCircle className="w-4 h-4" /> Post News / Event
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {msg && <div className="bg-blue-950/60 border border-blue-700/50 text-blue-200 px-4 py-2 rounded-xl text-sm">{msg}</div>}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-start">
          <section className="lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-blue-400" /> News Feed
              </h2>
              <span className="text-xs text-slate-400 font-medium">{news.length} {news.length === 1 ? 'story' : 'stories'}</span>
            </div>

            {!news.length && (
              <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-blue-400/70 mx-auto" />
                <p className="text-slate-300 font-medium">No news yet</p>
                <p className="text-slate-500 text-sm">Sign in with Gmail to share the first story.</p>
              </div>
            )}

            <div className="space-y-2.5">
              {news.map((item) => (
                <ChannelFeedRow
                  key={item.id}
                  item={item}
                  profilesMap={profilesMap}
                  userId={user?.id || null}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </section>

          <aside id="events" className="space-y-4 scroll-mt-20">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold tracking-tight flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-400" /> Occasions
              </h2>
              <span className="text-xs text-slate-400 font-medium">{events.length} upcoming</span>
            </div>

            {!events.length && (
              <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 text-center text-sm text-slate-400">
                No upcoming occasions posted yet.
              </div>
            )}

            <div className="space-y-3">
              {events.map((ev) => {
                const isVerified = ev.status === 'approved';
                const canDelete = user && user.id === ev.author_id;
                const orgProf = ev.author_id ? profilesMap[ev.author_id] : null;
                return (
                  <div key={ev.id} className="bg-slate-900/70 border border-white/10 rounded-2xl overflow-hidden shadow-lg shadow-black/20">
                    {ev.video_url ? (
                      <div className="bg-black">
                        <video src={ev.video_url} controls playsInline className="w-full max-h-44 object-contain" />
                      </div>
                    ) : (
                      ev.image_url && (
                        <div className="h-32 w-full overflow-hidden bg-slate-950">
                          <img src={ev.image_url} alt={ev.title} className="w-full h-full object-cover" />
                        </div>
                      )
                    )}
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                            <BadgeCheck className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">
                            <AlertCircle className="w-3 h-3" /> Unverified
                          </span>
                        )}
                        {canDelete && (
                          <button onClick={() => handleDelete('events', ev.id)} className="text-red-400 hover:text-red-300 text-xs inline-flex items-center gap-1">
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </div>
                      <h3 className="font-bold text-sm leading-snug">{ev.title}</h3>
                      {ev.author_id && (
                        <Link
                          href={orgProf?.username ? `/fast-browser/u/${orgProf.username}` : `/fast-browser/u/id/${ev.author_id}`}
                          className="text-xs text-blue-300 hover:underline inline-block"
                        >
                          {orgProf?.username ? `@${orgProf.username}` : 'View Profile'}
                        </Link>
                      )}
                      <p className="text-slate-300 text-xs leading-relaxed line-clamp-2">{ev.description}</p>
                      <div className="pt-2 space-y-1 border-t border-white/5 text-[11px] text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> <span className="truncate">{ev.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-blue-400 shrink-0" /> <span>{new Date(ev.event_date).toLocaleString()}</span>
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
          className="pointer-events-auto inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 active:scale-95 transition text-white font-semibold text-sm px-6 py-3.5 rounded-full shadow-2xl shadow-blue-600/40 ring-1 ring-white/20"
        >
          <PlusCircle className="w-5 h-5" /> Post News or Event
        </Link>
      </div>
    </main>
  );
}
