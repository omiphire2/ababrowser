'use client';
import AdminPushSender from '@/components/AdminPushSender';
import BrandLogo from '@/components/BrandLogo';

import SiteFooter from '@/components/SiteFooter';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AdminBroadcastBox from '@/components/AdminBroadcastBox';
import { Check, X, LogOut, Upload, Plus, ImagePlus, Trash2 } from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [tab, setTab] = useState<'queue' | 'post' | 'apps' | 'brand'>('queue');
  const [news, setNews] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [msg, setMsg] = useState('');

  // Admin post state
  const [postType, setPostType] = useState<'news' | 'event'>('news');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [postImages, setPostImages] = useState<File[]>([]);
  const [postPreviews, setPostPreviews] = useState<string[]>([]);

  // App download state
  const [platform, setPlatform] = useState<'android' | 'ios' | 'windows'>('android');
  const [downloadType, setDownloadType] = useState<'link' | 'file'>('link');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [version, setVersion] = useState('');
  const [appFile, setAppFile] = useState<File | null>(null);

  // Brand state
  const [siteName, setSiteName] = useState('ABA Browser');
  const [logoFile, setLogoFile] = useState<File | null>(null);

  async function loadData() {
    const { data: n } = await supabase.from('news_posts').select('*').eq('status', 'pending').order('created_at', { ascending: false });
    const { data: e } = await supabase.from('events').select('*').eq('status', 'pending').order('created_at', { ascending: false });
    setNews(n || []);
    setEvents(e || []);
  }

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      const adminEmail = 'honourmoses@gmail.com';
      if (!data.user || data.user.email?.toLowerCase() !== adminEmail) {
        router.replace('/admin/login');
        return;
      }
      else {
        setUser(data.user);
        loadData();
      }
    });
  }, [router]);

  async function moderate(table: 'news_posts' | 'events', id: string, status: 'approved' | 'rejected') {
    await supabase.from(table).update({ status }).eq('id', id);
    setMsg(`Marked as ${status}.`);
    loadData();
  }

  async function deletePost(table: 'news_posts' | 'events', id: string) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    setMsg(error ? error.message : 'Deleted post.');
    loadData();
  }

  async function handleAdminPost(e: React.FormEvent) {
    e.preventDefault();
    const urls: string[] = [];
    for (let i = 0; i < postImages.length; i++) {
      const file = postImages[i];
      const path = `admin-${postType}-${Date.now()}-${i}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('site-assets').upload(path, file);
      if (error) return setMsg(error.message);
      const { data } = supabase.storage.from('site-assets').getPublicUrl(path);
      urls.push(data.publicUrl);
    }
    const imageUrl = urls[0] || null;

    if (postType === 'news') {
      const { error } = await supabase.from('news_posts').insert({
        title, content: body, image_url: imageUrl, gallery_urls: urls, author_name: 'Admin', is_admin_post: true, status: 'approved',
      });
      if (error) return setMsg(error.message);
    } else {
      const { error } = await supabase.from('events').insert({
        title, description: body, image_url: imageUrl, location, event_date: new Date(eventDate).toISOString(),
        organizer_name: 'Admin', is_admin_post: true, status: 'approved',
      });
      if (error) return setMsg(error.message);
    }
    setTitle(''); setBody(''); setLocation(''); setEventDate(''); setPostImages([]); setPostPreviews([]);
    setMsg('Published directly to /fast-browser!');
  }

  async function handleSaveApp(e: React.FormEvent) {
    e.preventDefault();
    let finalUrl = downloadUrl;
    if (downloadType === 'file' && appFile) {
      const path = `${platform}-${Date.now()}-${appFile.name}`;
      const { error } = await supabase.storage.from('app-releases').upload(path, appFile);
      if (error) return setMsg(error.message);
      const { data } = supabase.storage.from('app-releases').getPublicUrl(path);
      finalUrl = data.publicUrl;
    }
    const { error } = await supabase.from('app_downloads').upsert(
      { platform, download_type: downloadType, url: finalUrl, version, updated_at: new Date().toISOString() },
      { onConflict: 'platform' }
    );
    setMsg(error ? error.message : `Saved ${platform} download!`);
  }

  async function handleSaveBrand(e: React.FormEvent) {
    e.preventDefault();
    let logoUrl: string | undefined;
    if (logoFile) {
      const path = `logo-${Date.now()}-${logoFile.name}`;
      const { error } = await supabase.storage.from('site-assets').upload(path, logoFile);
      if (error) return setMsg(error.message);
      const { data } = supabase.storage.from('site-assets').getPublicUrl(path);
      logoUrl = data.publicUrl;
    }
    const payload: any = { id: 1, site_name: siteName, updated_at: new Date().toISOString() };
    if (logoUrl) payload.logo_url = logoUrl;
    const { error } = await supabase.from('site_settings').upsert(payload, { onConflict: 'id' });
    setMsg(error ? error.message : 'Updated branding & logo!');
  }

  if (!user) return null;

  return (
    <main className="min-h-screen bg-[#070b14] text-white p-4 sm:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h1 className="text-2xl font-bold">ABA Browser Admin</h1>
            <p className="text-slate-400 text-xs">{user.email}</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/" className="text-slate-300 hover:text-white">Homepage</Link>
            <Link href="/fast-browser" className="text-slate-300 hover:text-white">/fast-browser</Link>
            <button onClick={() => supabase.auth.signOut().then(() => router.push('/admin/login'))} className="flex items-center gap-1 text-red-400">
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </header>

        {msg && <div className="bg-blue-950/60 border border-blue-700/50 text-blue-200 px-4 py-2.5 rounded-xl text-sm">{msg}</div>}

        <div className="flex flex-wrap gap-2">
          {[
            ['queue', `Verify Queue (${news.length + events.length})`],
            ['post', 'Post News / Event'],
            ['apps', 'App Downloads'],
            ['brand', 'Logo & Name'],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => { setTab(key as any); setMsg(''); }}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition ${tab === key ? 'bg-blue-600 text-white' : 'bg-slate-900 border border-white/10 text-slate-300'}`}
            >
              {label}
            </button>
          ))}
          <Link
            href="/admin/support"
            className="px-4 py-2 rounded-xl text-sm font-semibold border border-[#7d9956] bg-[#2f3e22] text-[#dce8cb] hover:bg-[#3f532d] transition"
          >
            Support Messages
          </Link>
        </div>

        {tab === 'queue' && (
          <div className="space-y-4">
            <h2 className="font-semibold text-lg">Pending News ({news.length})</h2>
            {news.map((n) => (
              <div key={n.id} className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row justify-between gap-4">
                <div className="flex gap-3">
                  {n.image_url && <BrandLogo src={n.image_url} alt="ABA Browser" />}
                  <div>
                    <h3 className="font-semibold">{n.title}</h3>
                    <p className="text-slate-400 text-sm mt-1">{n.content}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  <button onClick={() => moderate('news_posts', n.id, 'approved')} className="bg-emerald-600 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Approve</button>
                  <button onClick={() => moderate('news_posts', n.id, 'rejected')} className="bg-amber-600 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1"><X className="w-3.5 h-3.5" /> Reject</button>
                  <button onClick={() => deletePost('news_posts', n.id)} className="bg-red-600 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                </div>
              </div>
            ))}
            <h2 className="font-semibold text-lg pt-4">Pending Events ({events.length})</h2>
            {events.map((ev) => (
              <div key={ev.id} className="bg-slate-900/80 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row justify-between gap-4">
                <div className="flex gap-3">
                  {ev.image_url && <BrandLogo src={ev.image_url} alt="ABA Browser" />}
                  <div>
                    <h3 className="font-semibold">{ev.title}</h3>
                    <p className="text-slate-400 text-sm mt-1">{ev.description} — {ev.location}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2 shrink-0">
                  <button onClick={() => moderate('events', ev.id, 'approved')} className="bg-emerald-600 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Approve</button>
                  <button onClick={() => moderate('events', ev.id, 'rejected')} className="bg-amber-600 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1"><X className="w-3.5 h-3.5" /> Reject</button>
                  <button onClick={() => deletePost('events', ev.id)} className="bg-red-600 px-3 py-1.5 rounded-lg text-xs flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'post' && (
          <form onSubmit={handleAdminPost} className="max-w-xl bg-slate-900/80 border border-white/10 rounded-2xl p-5 space-y-4">
            <select value={postType} onChange={(e) => setPostType(e.target.value as any)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm">
              <option value="news">News Post</option>
              <option value="event">Event / Occasion</option>
            </select>
            {postPreviews.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {postPreviews.map((src, idx) => (
                  <div key={src + idx} className="relative aspect-square rounded-xl overflow-hidden border border-white/10">
                    <img src={src} alt="Preview" className="w-full h-full object-cover" />
                    <button type="button" onClick={() => {
                      const next = postImages.filter((_, i) => i !== idx);
                      setPostImages(next);
                      setPostPreviews(next.map((f) => URL.createObjectURL(f)));
                    }} className="absolute top-1.5 right-1.5 bg-black/75 p-1 rounded-full">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label className="flex items-center justify-center gap-2 border border-dashed border-white/20 rounded-xl p-4 cursor-pointer text-sm text-slate-300 bg-slate-950/60">
              <ImagePlus className="w-4 h-4" /> Add cover & gallery images (optional)
              <input type="file" accept="image/*" multiple onChange={(e) => {
                const files = Array.from(e.target.files || []);
                if (!files.length) return;
                const next = [...postImages, ...files].slice(0, 8);
                setPostImages(next);
                setPostPreviews(next.map((f) => URL.createObjectURL(f)));
              }} className="hidden" />
            </label>
            <input required placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm" />
            <textarea required rows={4} placeholder="Content / Description" value={body} onChange={(e) => setBody(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm" />
            {postType === 'event' && (
              <>
                <input required placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm" />
                <input required type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm" />
              </>
            )}
            <button type="submit" className="bg-blue-600 hover:bg-blue-500 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-1.5"><Plus className="w-4 h-4" /> Publish Immediately</button>
          </form>
        )}

        {tab === 'apps' && (
          <form onSubmit={handleSaveApp} className="max-w-xl bg-slate-900/80 border border-white/10 rounded-2xl p-5 space-y-4">
            <select value={platform} onChange={(e) => setPlatform(e.target.value as any)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm">
              <option value="android">Android</option>
              <option value="ios">iPhone (iOS)</option>
              <option value="windows">Windows</option>
            </select>
            <select value={downloadType} onChange={(e) => setDownloadType(e.target.value as any)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm">
              <option value="link">Store / External Link</option>
              <option value="file">Direct File Upload (.apk, .exe, etc.)</option>
            </select>
            <input placeholder="Version (e.g., 1.2.0)" value={version} onChange={(e) => setVersion(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm" />
            {downloadType === 'link' ? (
              <input required placeholder="https://play.google.com/..." value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm" />
            ) : (
              <input required type="file" onChange={(e) => setAppFile(e.target.files?.[0] || null)} className="w-full text-sm text-slate-300" />
            )}
            <button type="submit" className="bg-blue-600 hover:bg-blue-500 px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-1.5"><Upload className="w-4 h-4" /> Save Download</button>
          </form>
        )}

        {tab === 'brand' && (
          <form onSubmit={handleSaveBrand} className="max-w-xl bg-slate-900/80 border border-white/10 rounded-2xl p-5 space-y-4">
            <input required placeholder="Site Name" value={siteName} onChange={(e) => setSiteName(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2.5 text-sm" />
            <input type="file" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} className="w-full text-sm text-slate-300" />
            <button type="submit" className="bg-blue-600 hover:bg-blue-500 px-4 py-2.5 rounded-xl text-sm font-semibold">Update Logo & Name</button>
          </form>
        )}
      </div>
          <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-6 space-y-2">
  <div className="flex items-center justify-between gap-2">
    <span className="text-xs font-semibold text-[#c8e09e]">Broadcast Notification</span>
    <input
      type="password"
      placeholder="Admin key (if set)"
      onChange={(e) => { try { localStorage.setItem("aba_admin_support_key", e.target.value); } catch {} }}
      className="bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white w-44"
    />
  </div>
  <AdminBroadcastBox adminKey={typeof window !== "undefined" ? (localStorage.getItem("aba_admin_support_key") || "") : ""} />
</section>
          <SiteFooter />
        <AdminPushSender posts={[]} />
</main>
  );
}
