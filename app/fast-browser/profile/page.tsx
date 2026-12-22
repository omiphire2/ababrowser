'use client';

import SiteFooter from '@/components/SiteFooter';
import ProfilePrivacyEditor from '@/components/ProfilePrivacyEditor';
import BrandLogo from '@/components/BrandLogo';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { getCurrentProfile, isProfileComplete } from '@/lib/profile';
import {
  ArrowLeft,
  Check,
  Copy,
  UserCheck,
  UserPlus,
  Bell,
  LogOut,
  ShieldAlert,
  ExternalLink,
  Camera,
  ImagePlus,
  Trash2,
  ScanFace,
  Square,
} from 'lucide-react';

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [hiddenFields, setHiddenFields] = useState<string[]>([]);
  const [xUrl, setXUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  // Live face verification snapshot
  const [faceUrl, setFaceUrl] = useState<string | null>(null);
  const [faceBlob, setFaceBlob] = useState<Blob | null>(null);
  const [facePreview, setFacePreview] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [incoming, setIncoming] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [myNews, setMyNews] = useState<any[]>([]);
  const [myEvents, setMyEvents] = useState<any[]>([]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  async function startCamera() {
    setMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setMsg('Camera permission denied or unavailable. Allow camera access to take your face picture.');
    }
  }

  function captureFacePhoto() {
    const vid = videoRef.current;
    if (!vid) return;
    const canvas = document.createElement('canvas');
    canvas.width = vid.videoWidth || 640;
    canvas.height = vid.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        setFaceBlob(blob);
        setFacePreview(URL.createObjectURL(blob));
        stopCamera();
      },
      'image/jpeg',
      0.9
    );
  }

  async function loadSocialAndPosts(uid: string) {
    const [{ data: reqs }, { data: notifRows }, { data: nPosts }, { data: ePosts }] = await Promise.all([
      supabase
        .from('friend_requests')
        .select('*')
        .or(`requester_id.eq.${uid},recipient_id.eq.${uid}`)
        .order('created_at', { ascending: false }),
      supabase
        .from('post_notifications')
        .select('*')
        .eq('subscriber_id', uid)
        .eq('enabled', true),
      supabase
        .from('news_posts')
        .select('id, title, status, created_at')
        .eq('author_id', uid)
        .order('created_at', { ascending: false }),
      supabase
        .from('events')
        .select('id, title, status, created_at')
        .eq('author_id', uid)
        .order('created_at', { ascending: false }),
    ]);

    setMyNews(nPosts || []);
    setMyEvents(ePosts || []);

    const otherIds = new Set<string>();
    (reqs || []).forEach((r) => {
      if (r.requester_id !== uid) otherIds.add(r.requester_id);
      if (r.recipient_id !== uid) otherIds.add(r.recipient_id);
    });
    (notifRows || []).forEach((n) => otherIds.add(n.creator_id));

    let profileMap: Record<string, any> = {};
    if (otherIds.size > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, username, full_name, avatar_url, banner_url')
        .in('id', Array.from(otherIds));
      profileMap = Object.fromEntries((profs || []).map((p) => [p.id, p]));
    }

    const inc = (reqs || [])
      .filter((r) => r.recipient_id === uid && r.status === 'pending')
      .map((r) => ({ ...r, other: profileMap[r.requester_id] }));

    const acc = (reqs || [])
      .filter((r) => r.status === 'accepted')
      .map((r) => {
        const oid = r.requester_id === uid ? r.recipient_id : r.requester_id;
        return { ...r, other: profileMap[oid] };
      });

    setIncoming(inc);
    setFriends(acc);
    setSubs((notifRows || []).map((n) => ({ ...n, other: profileMap[n.creator_id] })));
  }

  useEffect(() => {
    async function init() {
      const { user: u, profile } = await getCurrentProfile();
      setUser(u);
      if (u) {
        setUsername(profile?.username || '');
        setFullName(profile?.full_name || u.user_metadata?.full_name || '');
        setPhone(profile?.phone || '');
        setBio(profile?.bio || '');
        setXUrl(profile?.x_url || '');
        setInstagramUrl(profile?.instagram_url || '');
        setTiktokUrl(profile?.tiktok_url || '');
        setYoutubeUrl(profile?.youtube_url || '');
        setWebsiteUrl(profile?.website_url || '');
        setAvatarUrl(profile?.avatar_url || u.user_metadata?.avatar_url || null);
        setBannerUrl(profile?.banner_url || null);
        setFaceUrl(profile?.face_verification_url || null);
        if (Array.isArray((profile as any)?.hidden_profile_fields)) {
          setHiddenFields((profile as any).hidden_profile_fields);
        } else {
          const { data: privRow } = await supabase
            .from('profiles')
            .select('hidden_profile_fields')
            .eq('id', u.id)
            .maybeSingle();
          setHiddenFields(
            Array.isArray(privRow?.hidden_profile_fields) ? privRow.hidden_profile_fields : []
          );
        }
        await loadSocialAndPosts(u.id);
      }
      setLoading(false);
    }
    init();
    return () => stopCamera();
  }, []);

  async function signInGoogle() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/fast-browser/profile` },
    });
  }

  async function uploadAsset(file: Blob | File, kind: 'avatar' | 'banner' | 'face', uid: string): Promise<string> {
    const ext = kind === 'face' ? 'jpg' : (file as File).name.split('.').pop() || 'jpg';
    const path = `profiles/${uid}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('site-assets').upload(path, file, {
      contentType: file.type || 'image/jpeg',
    });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('site-assets').getPublicUrl(path);
    return data.publicUrl;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    setMsg('');

    const cleanUsername = username.trim().toLowerCase().replace(/^@+/, '');
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      setMsg('Username must be 3–24 characters: lowercase letters, numbers, or underscores.');
      setSaving(false);
      return;
    }

    const effectiveFace = faceBlob || faceUrl;
    if (!effectiveFace) {
      setMsg('Please take a picture of your face with the camera before saving & posting.');
      setSaving(false);
      return;
    }

    try {
      let nextAvatar = avatarUrl;
      let nextBanner = bannerUrl;
      let nextFace = faceUrl;

      if (avatarFile) nextAvatar = await uploadAsset(avatarFile, 'avatar', user.id);
      if (bannerFile) nextBanner = await uploadAsset(bannerFile, 'banner', user.id);
      if (faceBlob) nextFace = await uploadAsset(faceBlob, 'face', user.id);

      const { error } = await supabase.from('profiles').upsert(
        {
          id: user.id,
          username: cleanUsername,
          full_name: fullName.trim(),
          phone: phone.trim(),
          bio: bio.trim(),
          avatar_url: nextAvatar,
          banner_url: nextBanner,
          face_verification_url: nextFace,
          face_verified_at: new Date().toISOString(),
          x_url: xUrl.trim() || null,
          instagram_url: instagramUrl.trim() || null,
          tiktok_url: tiktokUrl.trim() || null,
          youtube_url: youtubeUrl.trim() || null,
          website_url: websiteUrl.trim() || null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

      if (error) throw new Error(error.message);

      setUsername(cleanUsername);
      setAvatarUrl(nextAvatar);
      setBannerUrl(nextBanner);
      setFaceUrl(nextFace);
      setAvatarFile(null);
      setBannerFile(null);
      setFaceBlob(null);
      setAvatarPreview(null);
      setBannerPreview(null);
      setFacePreview(null);
      setMsg('Profile and face verification saved! You can now post news.');
      await loadSocialAndPosts(user.id);
    } catch (err: any) {
      setMsg(err?.message || 'Failed to save profile.');
    }
    setSaving(false);
  }

  async function deleteMyPost(table: 'news_posts' | 'events', id: string) {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) setMsg(error.code === '23505' ? 'That username is already taken.' : error.message);
    else {
      setMsg('Post deleted.');
      if (user) await loadSocialAndPosts(user.id);
    }
  }

  async function respondRequest(id: string, status: 'accepted' | 'declined') {
    await supabase.from('friend_requests').update({ status }).eq('id', id);
    if (user) await loadSocialAndPosts(user.id);
  }

  async function toggleNotify(creatorId: string) {
    if (!user) return;
    await supabase
      .from('post_notifications')
      .update({ enabled: false })
      .eq('subscriber_id', user.id)
      .eq('target_user_id', creatorId);
    await loadSocialAndPosts(user.id);
  }

  const complete = isProfileComplete({
    username,
    full_name: fullName,
    phone,
    bio,
    face_verification_url: facePreview || faceUrl,
  });

  const shareUrl =
    typeof window !== 'undefined' && username
      ? `${window.location.origin}/fast-browser/u/${username}`
      : '';

  function copyLink() {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const shownBanner = bannerPreview || bannerUrl;
  const shownAvatar = avatarPreview || avatarUrl;
  const shownFace = facePreview || faceUrl;

  return (
    <main className="min-h-screen bg-[#070b14] text-white pb-16">
      <header className="sticky top-0 z-20 bg-[#070b14]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/fast-browser" className="text-slate-300 hover:text-white text-sm inline-flex items-center gap-2 font-medium">
            <ArrowLeft className="w-4 h-4" /> Back to Feed
          </Link>
          {user && (
            <div className="flex items-center gap-2">
              <Link
                href="/fast-browser/chat"
                className="text-xs font-semibold text-[#dce8cb] bg-[#2f3e22] border border-[#7d9956] hover:bg-[#3f532d] px-3 py-1.5 rounded-xl transition"
              >
                Chat
              </Link>
              <Link
                href="/fast-browser/notifications"
                className="text-xs font-semibold text-[#dce8cb] bg-[#1a2714] border border-[#3b522c] hover:border-[#8fb063] px-3 py-1.5 rounded-xl transition"
              >
                Alerts
              </Link>
              <Link
                href="/fast-browser/messages"
                className="text-xs font-semibold text-[#c8e09e] bg-[#0e170b] border border-[#2b3b24] hover:border-[#7d9956] px-3 py-1.5 rounded-xl transition"
              >
                Admin
              </Link>
            <button
              onClick={() => supabase.auth.signOut().then(() => setUser(null))}
              className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {loading ? (
          <p className="text-slate-400 text-sm">Loading profile...</p>
        ) : !user ? (
          <div className="bg-slate-900/80 border border-white/10 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto">
            <h1 className="text-2xl font-bold">Sign in with Gmail</h1>
            <p className="text-slate-400 text-sm">
              You can read posts freely, but you must sign in, complete your details, and take a face picture before posting.
            </p>
            <button
              onClick={signInGoogle}
              className="w-full bg-white text-slate-900 font-semibold py-3 rounded-xl text-sm hover:bg-slate-100 transition"
            >
              Continue with Google (Gmail)
            </button>
          </div>
        ) : (
          <>
            {!complete && (
              <div className="bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-2xl p-4 flex items-start gap-3 text-sm">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Complete your details & face picture to post</p>
                  <p className="text-amber-200/80 text-xs mt-0.5">
                    Required: username, full name, phone number, bio, and a live camera picture of your face.
                  </p>
                </div>
              </div>
            )}

            {msg && (
              <div className="bg-blue-950/60 border border-blue-700/50 text-blue-200 px-4 py-3 rounded-2xl text-sm">
                {msg}
              </div>
            )}

            {username && (
              <div className="bg-slate-900/80 border border-white/10 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-400">Your shareable profile link</p>
                  <p className="text-sm font-mono text-blue-300 truncate">{shareUrl}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy Link'}
                  </button>
                  <Link
                    href={`/fast-browser/u/${username}`}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    Open <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            <form onSubmit={handleSave} className="bg-slate-900/80 border border-white/10 rounded-3xl overflow-hidden space-y-5">
              <div className="relative">
                <div className="relative h-40 sm:h-52 w-full bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 overflow-hidden">
                  {shownBanner && <img src={shownBanner} alt="Profile banner" className="w-full h-full object-cover" />}
                  <label className="absolute top-3 right-3 bg-black/70 hover:bg-black/90 text-white text-xs font-semibold px-3 py-1.5 rounded-full cursor-pointer inline-flex items-center gap-1.5 backdrop-blur">
                    <ImagePlus className="w-3.5 h-3.5" /> Change Banner
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setBannerFile(f);
                        setBannerPreview(f ? URL.createObjectURL(f) : null);
                      }}
                    />
                  </label>
                </div>

                <div className="px-5 sm:px-7 -mt-12 sm:-mt-14 flex items-end justify-between">
                  <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full ring-4 ring-slate-900 bg-slate-800 overflow-hidden shrink-0">
                    {shownAvatar ? (
                      <img src={shownAvatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-slate-400">
                        {(fullName || username || 'A')[0]?.toUpperCase()}
                      </div>
                    )}
                    <label className="absolute inset-0 bg-black/45 hover:bg-black/65 flex items-center justify-center cursor-pointer transition">
                      <Camera className="w-5 h-5 text-white" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0] || null;
                          setAvatarFile(f);
                          setAvatarPreview(f ? URL.createObjectURL(f) : null);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="px-5 sm:px-7 pb-6 space-y-4">
                <h1 className="text-xl font-bold">Edit Profile</h1>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Username *</label>
                    <input
                      required
                      placeholder="e.g. aba_reporter"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Full Name *</label>
                    <input
                      required
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Phone Number (optional)</label>
                    <input
                      required
                      placeholder="+234 800 000 0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Website Link</label>
                    <input
                      placeholder="https://..."
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Bio / Info *</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Tell readers about yourself..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                {/* Mandatory Live Face Snapshot */}
                <div className="bg-slate-950/80 border border-white/10 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                      <ScanFace className="w-4 h-4 text-emerald-400" />
                      Face Verification Photo *
                    </div>
                    {shownFace && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        Captured
                      </span>
                    )}
                  </div>

                  {cameraActive ? (
                    <div className="space-y-2.5">
                      <video ref={videoRef} playsInline muted className="w-full max-h-64 rounded-xl bg-black object-cover" />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={captureFacePhoto}
                          className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Camera className="w-4 h-4" /> Snap Face Photo
                        </button>
                        <button
                          type="button"
                          onClick={stopCamera}
                          className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Square className="w-3.5 h-3.5" /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {shownFace ? (
                          <img src={shownFace} alt="Face verification" className="w-16 h-16 rounded-xl object-cover border border-white/10" />
                        ) : (
                          <div className="w-16 h-16 rounded-xl bg-slate-900 border border-dashed border-white/15 flex items-center justify-center text-xs text-slate-500">
                            No photo
                          </div>
                        )}
                        <p className="text-xs text-slate-400">
                          Take a live picture of your face with your camera before posting news.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={startCamera}
                        className="bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Camera className="w-4 h-4" /> {shownFace ? 'Retake Face Photo' : 'Open Camera'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input placeholder="X / Twitter URL" value={xUrl} onChange={(e) => setXUrl(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm" />
                  <input placeholder="Instagram URL" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm" />
                  <input placeholder="TikTok URL" value={tiktokUrl} onChange={(e) => setTiktokUrl(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm" />
                  <input placeholder="YouTube URL" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm" />
                </div>

                {user?.id && (
                  <ProfilePrivacyEditor
                    userId={user.id}
                    initialHidden={hiddenFields}
                    onSaved={(nextHidden) => setHiddenFields(nextHidden)}
                  />
                )}

                <button
                  disabled={saving}
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 px-6 py-3 rounded-xl text-sm font-semibold"
                >
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>

            {/* Poster's own posts with Delete */}
            <section className="bg-slate-900/80 border border-white/10 rounded-3xl p-5 space-y-3">
              <h2 className="font-bold text-sm">My Posts ({myNews.length + myEvents.length})</h2>
              {!myNews.length && !myEvents.length && (
                <p className="text-xs text-slate-500">You haven&apos;t posted any news or events yet.</p>
              )}
              <div className="space-y-2">
                {myNews.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 bg-slate-950/70 border border-white/10 rounded-2xl px-4 py-2.5">
                    <Link href={`/fast-browser/news/${p.id}`} className="text-sm font-medium truncate hover:text-blue-400">
                      [News] {p.title}
                    </Link>
                    <button
                      onClick={() => deleteMyPost('news_posts', p.id)}
                      className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                ))}
                {myEvents.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between gap-3 bg-slate-950/70 border border-white/10 rounded-2xl px-4 py-2.5">
                    <span className="text-sm font-medium truncate">[Event] {ev.title}</span>
                    <button
                      onClick={() => deleteMyPost('events', ev.id)}
                      className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <section className="bg-slate-900/80 border border-white/10 rounded-3xl p-5 space-y-3">
                <h2 className="font-bold flex items-center gap-2 text-sm">
                  <UserPlus className="w-4 h-4 text-blue-400" /> Friend Requests ({incoming.length})
                </h2>
                {!incoming.length && <p className="text-xs text-slate-500">No pending requests.</p>}
                {incoming.map((r) => (
                  <div key={r.id} className="bg-slate-950/70 border border-white/10 rounded-2xl p-3 space-y-2">
                    <Link href={`/fast-browser/u/${r.other?.username || ''}`} className="text-sm font-semibold block hover:text-blue-400">
                      {r.other?.full_name || r.other?.username || 'User'}
                    </Link>
                    <div className="flex gap-2">
                      <button onClick={() => respondRequest(r.id, 'accepted')} className="flex-1 bg-emerald-600 py-1.5 rounded-lg text-xs font-semibold">Accept</button>
                      <button onClick={() => respondRequest(r.id, 'declined')} className="flex-1 bg-slate-800 py-1.5 rounded-lg text-xs font-semibold">Decline</button>
                    </div>
                  </div>
                ))}
              </section>

              <section className="bg-slate-900/80 border border-white/10 rounded-3xl p-5 space-y-3">
                <h2 className="font-bold flex items-center gap-2 text-sm">
                  <UserCheck className="w-4 h-4 text-emerald-400" /> Friends ({friends.length})
                </h2>
                {!friends.length && <p className="text-xs text-slate-500">No friends yet.</p>}
                {friends.map((f) => {
                  const friendName = f.other?.full_name || f.other?.username || 'User';
                  const friendId = f.other?.id || '';
                  return (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-2 bg-slate-950/70 border border-white/10 rounded-2xl p-3"
                    >
                      <Link
                        href={`/fast-browser/u/${f.other?.username || ''}`}
                        className="min-w-0 flex-1 truncate text-sm hover:text-blue-400"
                      >
                        {friendName}
                      </Link>
                      {friendId && (
                        <Link
                          href={`/fast-browser/chat?peerId=${encodeURIComponent(friendId)}&name=${encodeURIComponent(friendName)}`}
                          className="shrink-0 rounded-xl border border-[#7d9956] bg-[#2f3e22] px-3 py-1.5 text-xs font-semibold text-[#dce8cb] hover:bg-[#3f532d] transition"
                        >
                          Chat
                        </Link>
                      )}
                    </div>
                  );
                })}
              </section>

              <section className="bg-slate-900/80 border border-white/10 rounded-3xl p-5 space-y-3">
                <h2 className="font-bold flex items-center gap-2 text-sm">
                  <Bell className="w-4 h-4 text-amber-400" /> Post Alerts ({subs.length})
                </h2>
                {!subs.length && <p className="text-xs text-slate-500">No active post alerts.</p>}
                {subs.map((s) => (
                  <div key={s.id} className="bg-slate-950/70 border border-white/10 rounded-2xl p-3 flex items-center justify-between gap-2">
                    <Link href={`/fast-browser/u/${s.other?.username || ''}`} className="text-sm truncate hover:text-blue-400">
                      {s.other?.full_name || s.other?.username || 'Creator'}
                    </Link>
                    <button onClick={() => toggleNotify(s.creator_id)} className="text-xs text-slate-400 hover:text-red-400 shrink-0">
                      Turn off
                    </button>
                  </div>
                ))}
              </section>
            </div>
          </>
        )}
      </div>
          <SiteFooter />
      </main>
  );
}
