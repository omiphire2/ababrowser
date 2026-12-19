'use client';

import { useEffect, useState } from 'react';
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

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 space-y-6">
        {msg && <div className="bg-blue-950/60 border border-blue-700/50 text-blue-200 px-4 py-2 rounded-xl text-sm">{msg}</div>}

        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:hidden">
          <a href="#news" className="shrink-0 px-4 py-2 rounded-full text-xs font-semibold bg-blue-600/20 text-blue-300 border border-blue-500/30 flex items-center gap-1.5">
            <Newspaper className="w-3.5 h-3.5" /> Latest News
          </a>
          <a href="#events" className="shrink-0 px-4 py-2 rounded-full text-xs font-semibold bg-emerald-600/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Occasions
          </a>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <section id="news" className="lg:col-span-2 space-y-5 scroll-mt-20">
            <div className="flex items-center justify-between">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
                <Newspaper className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" /> News Feed
              </h1>
              <span className="text-xs text-slate-400 font-medium">{news.length} {news.length === 1 ? 'story' : 'stories'}</span>
            </div>

            {!news.length && (
              <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-8 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-blue-400/70 mx-auto" />
                <p className="text-slate-300 font-medium">No news yet</p>
                <p className="text-slate-500 text-sm">Sign in with Gmail to share the first story.</p>
              </div>
            )}

            <div className="space-y-5">
              {news.map((item) => {
                const isVerified = item.status === 'approved';
                const canDelete = user && user.id === item.author_id;
                const authorProf = item.author_id ? profilesMap[item.author_id] : null;
                const photoCount = Math.max(
                  Array.isArray(item.gallery_urls) ? item.gallery_urls.length : 0,
                  item.image_url ? 1 : 0
                );

                return (
                  <article key={item.id} className="group bg-slate-900/70 border border-white/10 hover:border-blue-500/30 transition rounded-3xl overflow-hidden shadow-xl shadow-black/20">
                    {item.video_url ? (
                      <div className="relative bg-black border-b border-white/5">
                        <video src={item.video_url} controls playsInline className="w-full max-h-80 object-contain" />
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/70 text-white">
                          <Video className="w-3.5 h-3.5" /> Video
                        </span>
                      </div>
                    ) : (
                      item.image_url && (
                        <Link href={`/fast-browser/news/${item.id}`} className="block relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-slate-950">
                          <img src={item.image_url} alt={item.title} className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-500" />
                          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-900/90 to-transparent" />
                          {photoCount > 1 && (
                            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-black/70 backdrop-blur text-white">
                              <Images className="w-3.5 h-3.5" /> {photoCount} photos
                            </span>
                          )}
                        </Link>
                      )
                    )}

                    <div className="p-4 sm:p-6 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.author_id ? (
                            <Link
                              href={authorProf?.username ? `/fast-browser/u/${authorProf.username}` : `/fast-browser/u/id/${item.author_id}`}
                              className="font-medium text-blue-300 hover:underline"
                            >
                              {authorProf?.full_name || item.author_name || 'User'}{authorProf?.username ? ` (@${authorProf.username})` : ''}
                            </Link>
                          ) : (
                            <span className="font-medium text-slate-200">{item.is_admin_post ? 'Admin' : item.author_name || 'Community'}</span>
                          )}
                          {isVerified ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                              <BadgeCheck className="w-3 h-3" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">
                              <AlertCircle className="w-3 h-3" /> Unverified
                            </span>
                          )}
                          {item.location && (
                            <span className="inline-flex items-center gap-1 text-slate-300">
                              <MapPin className="w-3 h-3 text-emerald-400" /> {item.location}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                          </span>
                          {canDelete && (
                            <button onClick={() => handleDelete('news_posts', item.id)} className="text-red-400 hover:text-red-300 inline-flex items-center gap-1">
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          )}
                        </div>
                      </div>

                      <Link href={`/fast-browser/news/${item.id}`} className="block group/title">
                        <h2 className="text-lg sm:text-xl font-bold leading-snug tracking-tight text-white group-hover/title:text-blue-400 transition">
                          {item.title}
                        </h2>
                      </Link>

                      <p className="text-slate-300 text-sm sm:text-[15px] leading-relaxed line-clamp-3">
                        {item.content}
                      </p>

                      <Link
                        href={`/fast-browser/news/${item.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 pt-1"
                      >
                        Read full story <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <aside id="events" className="space-y-5 scroll-mt-20">
            <div className="flex items-center justify-between">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" /> Occasions
              </h2>
              <span className="text-xs text-slate-400 font-medium">{events.length} upcoming</span>
            </div>

            {!events.length && (
              <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-6 text-center text-sm text-slate-400">
                No upcoming occasions posted yet.
              </div>
            )}

            <div className="space-y-4">
              {events.map((ev) => {
                const isVerified = ev.status === 'approved';
                const canDelete = user && user.id === ev.author_id;
                const orgProf = ev.author_id ? profilesMap[ev.author_id] : null;
                return (
                  <div key={ev.id} className="bg-slate-900/70 border border-white/10 rounded-3xl overflow-hidden shadow-lg shadow-black/20">
                    {ev.video_url ? (
                      <div className="bg-black">
                        <video src={ev.video_url} controls playsInline className="w-full max-h-56 object-contain" />
                      </div>
                    ) : (
                      ev.image_url && (
                        <div className="aspect-[16/10] w-full overflow-hidden bg-slate-950">
                          <img src={ev.image_url} alt={ev.title} className="w-full h-full object-cover" />
                        </div>
                      )
                    )}
                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        {isVerified ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium">
                            <BadgeCheck className="w-3 h-3" /> Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-amber-500/15 text-amber-300 border border-amber-500/30 font-medium">
                            <AlertCircle className="w-3 h-3" /> Unverified
                          </span>
                        )}
                        {canDelete && (
                          <button onClick={() => handleDelete('events', ev.id)} className="text-red-400 hover:text-red-300 text-xs inline-flex items-center gap-1">
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </div>
                      <h3 className="font-bold text-base sm:text-lg leading-snug">{ev.title}</h3>
                      {ev.author_id && (
                        <Link
                          href={orgProf?.username ? `/fast-browser/u/${orgProf.username}` : `/fast-browser/u/id/${ev.author_id}`}
                          className="text-xs text-blue-300 hover:underline inline-block"
                        >
                          {orgProf?.username ? `@${orgProf.username}` : 'View Profile'}
                        </Link>
                      )}
                      <p className="text-slate-300 text-sm leading-relaxed">{ev.description}</p>
                      <div className="pt-2 space-y-1.5 border-t border-white/5 text-xs text-slate-400">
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
