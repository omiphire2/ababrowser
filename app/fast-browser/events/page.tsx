'use client';

import SiteFooter from '@/components/SiteFooter';
import BrandLogo from '@/components/BrandLogo';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { Calendar, MapPin, PlusCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';

export default function EventsPage() {
  const [user, setUser] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  async function loadEvents() {
    const [{ data: u }, { data: e }] = await Promise.all([
      supabase.auth.getUser(),
      supabase
        .from('events')
        .select('*')
        .in('status', ['pending', 'approved'])
        .order('event_date', { ascending: true }),
    ]);
    setUser(u.user || null);
    setEvents(e || []);
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function handlePostEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/fast-browser/events` },
      });
      return;
    }
    setSubmitting(true);
    setMsg('');
    const { error } = await supabase.from('events').insert({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      event_date: eventDate,
      image_url: imageUrl.trim() || null,
      author_id: user.id,
      status: 'pending',
    });
    setSubmitting(false);
    if (error) {
      setMsg(error.message);
    } else {
      setTitle('');
      setDescription('');
      setLocation('');
      setEventDate('');
      setImageUrl('');
      setMsg('Event posted!');
      loadEvents();
    }
  }

  return (
    <main className="min-h-screen bg-[#050805] text-white pb-16">
      <header className="sticky top-0 z-20 bg-[#050805]/92 backdrop-blur-xl border-b border-[#24321e]">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <Link href="/fast-browser" className="inline-flex items-center gap-2 text-sm font-semibold text-[#c5de9d] hover:text-white">
            <ArrowLeft className="w-4 h-4" /> Back to News
          </Link>
          <span className="font-bold text-base text-white">Events &amp; Occasions</span>
          <Link href="/fast-browser/profile" className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-[#0e150c] border border-[#3c4f31]">
            Profile
          </Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 pt-6 space-y-8">
        <section className="rounded-3xl border border-[#5a7341]/70 bg-[#0b120a] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-[#a9c47e]" />
            <h1 className="text-lg font-extrabold text-white">Post an Event</h1>
          </div>

          {msg && (
            <div className="flex items-center gap-2 text-xs font-semibold bg-[#142012] border border-[#6e874c]/70 text-[#d5e8b2] px-3.5 py-2 rounded-xl">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {msg}
            </div>
          )}

          <form onSubmit={handlePostEvent} className="space-y-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Event title"
              className="w-full rounded-xl bg-[#050805] border border-[#2d3e26] px-3.5 py-2.5 text-sm text-white placeholder:text-[#7c8f6e] focus:outline-none focus:border-[#a9c47e]"
            />
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Event details, schedule, or entry info"
              className="w-full rounded-xl bg-[#050805] border border-[#2d3e26] px-3.5 py-2.5 text-sm text-white placeholder:text-[#7c8f6e] focus:outline-none focus:border-[#a9c47e]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location (e.g. Aba)"
                className="w-full rounded-xl bg-[#050805] border border-[#2d3e26] px-3.5 py-2.5 text-sm text-white placeholder:text-[#7c8f6e] focus:outline-none focus:border-[#a9c47e]"
              />
              <input
                required
                type="datetime-local"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl bg-[#050805] border border-[#2d3e26] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#a9c47e]"
              />
            </div>
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Optional flyer image URL"
              className="w-full rounded-xl bg-[#050805] border border-[#2d3e26] px-3.5 py-2.5 text-sm text-white placeholder:text-[#7c8f6e] focus:outline-none focus:border-[#a9c47e]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#3d522b] hover:bg-[#4e6937] border border-[#9cb575]/60 text-sm font-bold text-white transition"
            >
              {user ? (submitting ? 'Posting...' : 'Publish Event') : 'Sign in with Gmail to Post'}
            </button>
          </form>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#a9c47e]" /> Upcoming Events ({events.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {events.map((ev) => (
              <div key={ev.id} className="rounded-2xl border border-[#24321e] bg-[#080d07] overflow-hidden">
                {ev.image_url && (
                  <div className="h-44 w-full bg-black">
                    <img src={ev.image_url} alt={ev.title} className="w-full h-full object-contain" />
                  </div>
                )}
                <div className="p-4 space-y-2">
                  <h3 className="font-bold text-white">{ev.title}</h3>
                  <p className="text-xs text-[#dce5d1] line-clamp-3">{ev.description}</p>
                  <div className="pt-2 border-t border-[#24321e] text-[11px] text-[#b4c2a3] space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#a9c47e]" /> {ev.location}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#a9c47e]" /> {new Date(ev.event_date).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
          <SiteFooter />
      </main>
  );
}
