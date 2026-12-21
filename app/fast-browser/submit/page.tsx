'use client';

import SiteFooter from '@/components/SiteFooter';
import BrandLogo from '@/components/BrandLogo';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, ImagePlus, Video, X, LogOut, MapPin } from 'lucide-react';
import { getCurrentProfile, isProfileComplete, UserProfile } from '@/lib/profile';

export default function SubmitPage() {
  const [user, setUser] = useState<any>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [type, setType] = useState<'news' | 'event'>('news');
  const [mediaMode, setMediaMode] = useState<'text' | 'photos' | 'video' | 'mixed'>('mixed');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [author, setAuthor] = useState('');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('');

  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreview, setVideoPreview] = useState<string | null>(null);

  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getCurrentProfile().then(({ user: u, profile: p }) => {
      setUser(u);
      setProfile(p);
      if (p?.full_name) setAuthor(p.full_name);
      else if (u?.user_metadata?.full_name) setAuthor(u.user_metadata.full_name);
      setCheckingAuth(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (session?.user?.user_metadata?.full_name) {
        setAuthor((prev) => prev || session.user.user_metadata.full_name);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function signInWithGoogle() {
    setError('');
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/fast-browser/submit` },
    });
    if (err) setError(err.message);
  }

  function handleImagesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const combined = [...imageFiles, ...files].slice(0, 8);
    setImageFiles(combined);
    setPreviews(combined.map((f) => URL.createObjectURL(f)));
  }

  function removeImage(index: number) {
    const nextFiles = imageFiles.filter((_, i) => i !== index);
    setImageFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  }

  function handleVideoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setVideoFile(file);
    setVideoPreview(file ? URL.createObjectURL(file) : null);
  }

  async function uploadAsset(file: File, prefix: string): Promise<string> {
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${prefix}-${Date.now()}-${cleanName}`;
    const { error: uploadErr } = await supabase.storage.from('site-assets').upload(path, file);
    if (uploadErr) throw new Error(uploadErr.message);
    const { data } = supabase.storage.from('site-assets').getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError('');

    try {
      const wantPhotos = mediaMode === 'photos' || mediaMode === 'mixed';
      const wantVideo = mediaMode === 'video' || mediaMode === 'mixed';

      let urls: string[] = [];
      if (wantPhotos && imageFiles.length > 0) {
        for (let i = 0; i < imageFiles.length; i++) {
          urls.push(await uploadAsset(imageFiles[i], `${type}-img-${i}`));
        }
      }

      let videoUrl: string | null = null;
      if (wantVideo && videoFile) {
        videoUrl = await uploadAsset(videoFile, `${type}-vid`);
      }

      const coverUrl = urls[0] || null;
      const computedMediaType =
        urls.length > 0 && videoUrl
          ? 'mixed'
          : videoUrl
            ? 'video'
            : urls.length > 0
              ? 'photos'
              : 'text';

      if (type === 'news') {
        const { error: err } = await supabase.from('news_posts').insert({
          title,
          content: body,
          location: location.trim() || null,
          image_url: coverUrl,
          gallery_urls: urls,
          video_url: videoUrl,
          media_type: computedMediaType,
          author_name: profile?.full_name || author || user.email || 'User',
          author_id: user.id,
          status: 'pending',
        });
        if (err) throw new Error(err.message);
      } else {
        const { error: err } = await supabase.from('events').insert({
          title,
          description: body,
          image_url: coverUrl,
          video_url: videoUrl,
          location: location.trim(),
          event_date: new Date(eventDate).toISOString(),
          organizer_name: profile?.full_name || author || user.email || 'User',
          author_id: user.id,
          status: 'pending',
        });
        if (err) throw new Error(err.message);
      }
      setDone(true);
    } catch (err: any) {
      setError(err?.message || 'Something went wrong.');
    }
    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-[#070b14] text-white px-4 py-6 sm:py-10">
      <div className="max-w-lg mx-auto">
        <Link href="/fast-browser" className="text-slate-400 hover:text-white text-sm inline-flex items-center gap-1.5 mb-5">
          <ArrowLeft className="w-4 h-4" /> Back to Feed
        </Link>

        <div className="bg-slate-900/80 border border-white/10 rounded-3xl p-5 sm:p-7 shadow-2xl">
          <div className="flex items-start justify-between gap-3 mb-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight mb-1">Share with ABA Browser</h1>
              <p className="text-slate-400 text-sm">
                Post text, photos, or video. Goes live marked <span className="text-amber-400 font-medium">Unverified</span>.
              </p>
            </div>
            {user && (
              <button
                type="button"
                onClick={() => supabase.auth.signOut()}
                className="text-xs text-slate-400 hover:text-red-400 inline-flex items-center gap-1 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            )}
          </div>

          {checkingAuth ? (
            <p className="text-sm text-slate-400 py-8 text-center">Checking sign-in status...</p>
          ) : !user ? (
            <div className="py-6 text-center space-y-4">
              <p className="text-slate-300 text-sm">Sign in with your Gmail / Google account to post news or events.</p>
              {error && <p className="text-red-400 text-sm bg-red-950/40 border border-red-800/40 rounded-xl px-3 py-2">{error}</p>}
              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full bg-white hover:bg-slate-100 text-slate-900 font-semibold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition"
              >
                Continue with Google (Gmail)
              </button>
            </div>
          ) : !isProfileComplete(profile) ? (
            <div className="py-6 text-center space-y-4">
              <p className="text-amber-300 text-sm font-medium">Complete your profile before posting news or events.</p>
              <p className="text-slate-400 text-xs">Add your username, full name, phone number, bio, and take a live picture of your face.</p>
              <Link href="/fast-browser/profile" className="inline-block bg-blue-600 hover:bg-blue-500 px-6 py-2.5 rounded-xl text-sm font-semibold">
                Complete Profile
              </Link>
            </div>
          ) : done ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle className="w-14 h-14 text-emerald-400 mx-auto" />
              <h2 className="text-xl font-bold">Posted as Unverified!</h2>
              <p className="text-slate-400 text-sm">Your post is live on /fast-browser.</p>
              <Link href="/fast-browser" className="inline-block mt-4 bg-blue-600 hover:bg-blue-500 px-6 py-2.5 rounded-xl text-sm font-semibold">
                View on Feed
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="text-xs text-slate-400 bg-slate-950/70 border border-white/10 rounded-xl px-3 py-2 flex items-center justify-between">
                <span>Posting as <strong className="text-white">@{profile?.username}</strong></span>
                <Link href="/fast-browser/profile" className="text-blue-400 hover:underline">Edit Profile</Link>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-950 rounded-2xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setType('news')}
                  className={`py-2.5 rounded-xl text-sm font-semibold transition ${type === 'news' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                >
                  News Post
                </button>
                <button
                  type="button"
                  onClick={() => setType('event')}
                  className={`py-2.5 rounded-xl text-sm font-semibold transition ${type === 'event' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                >
                  Occasion / Event
                </button>
              </div>

              {/* Media mode selector */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Format</label>
                <div className="grid grid-cols-4 gap-1.5 bg-slate-950 p-1 rounded-xl border border-white/10 text-xs font-semibold">
                  {[
                    ['mixed', 'Photos+Vid'],
                    ['photos', 'Photos'],
                    ['video', 'Video'],
                    ['text', 'Text Only'],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMediaMode(key as any)}
                      className={`py-2 rounded-lg transition ${mediaMode === key ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {(mediaMode === 'photos' || mediaMode === 'mixed') && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Photos (up to 8)</label>
                  {previews.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mb-2.5">
                      {previews.map((src, idx) => (
                        <div key={src + idx} className="relative aspect-square rounded-xl overflow-hidden border border-white/10 bg-slate-950">
                          <img src={src} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute top-1.5 right-1.5 bg-black/75 text-white p-1 rounded-full"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <label className="flex items-center justify-center gap-2 border-2 border-dashed border-white/15 hover:border-blue-500/50 rounded-2xl p-4 cursor-pointer bg-slate-950/50 text-sm text-slate-300">
                    <ImagePlus className="w-5 h-5 text-slate-400" />
                    <span>{previews.length ? 'Add more photos' : 'Attach photos'}</span>
                    <input type="file" accept="image/*" multiple onChange={handleImagesChange} className="hidden" />
                  </label>
                </div>
              )}

              {(mediaMode === 'video' || mediaMode === 'mixed') && (
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">Video (optional)</label>
                  {videoPreview ? (
                    <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-slate-950">
                      <video src={videoPreview} controls className="w-full max-h-60 object-contain" />
                      <button
                        type="button"
                        onClick={() => { setVideoFile(null); setVideoPreview(null); }}
                        className="absolute top-2 right-2 bg-black/75 text-white p-1.5 rounded-full"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex items-center justify-center gap-2 border-2 border-dashed border-white/15 hover:border-blue-500/50 rounded-2xl p-4 cursor-pointer bg-slate-950/50 text-sm text-slate-300">
                      <Video className="w-5 h-5 text-slate-400" />
                      <span>Attach MP4 / WebM video</span>
                      <input type="file" accept="video/*" onChange={handleVideoChange} className="hidden" />
                    </label>
                  )}
                </div>
              )}

              <input
                required
                placeholder={type === 'news' ? 'News headline' : 'Event / occasion name'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 focus:border-blue-500 outline-none rounded-xl px-4 py-3 text-sm"
              />

              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  required={type === 'event'}
                  placeholder={type === 'news' ? 'Location this news is for (e.g. Aba, Abia State)' : 'Event location'}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 focus:border-blue-500 outline-none rounded-xl pl-10 pr-4 py-3 text-sm"
                />
              </div>

              {type === 'event' && (
                <input
                  required
                  type="datetime-local"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 focus:border-blue-500 outline-none rounded-xl px-4 py-3 text-sm"
                />
              )}

              <textarea
                required
                rows={7}
                placeholder={type === 'news' ? 'Write the full news story...' : 'Describe the occasion...'}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 focus:border-blue-500 outline-none rounded-xl px-4 py-3 text-sm"
              />

              {error && <p className="text-red-400 text-sm bg-red-950/40 border border-red-800/40 rounded-xl px-3 py-2">{error}</p>}
              <button
                disabled={loading}
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 active:scale-[0.99] disabled:opacity-50 py-3 rounded-xl font-semibold text-sm shadow-lg shadow-blue-600/25 transition"
              >
                {loading ? 'Uploading & Posting...' : 'Post Now (Unverified)'}
              </button>
            </form>
          )}
        </div>
      </div>
          <SiteFooter />
      </main>
  );
}
