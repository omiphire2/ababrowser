'use client';
import { getSafeOAuthRedirect } from '@/lib/oauthRedirect';
import PostViewCounter from '@/components/PostViewCounter';
import { notifyUserEvent } from '@/lib/notify';
import BrandLogo from '@/components/BrandLogo';

import SiteFooter from '@/components/SiteFooter';

import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import FeedPostControls from '@/components/FeedPostControls';
import AdminSpotlightManager from '@/components/AdminSpotlightManager';
import SpotlightSlider from '@/components/SpotlightSlider';
import { Calendar, MapPin, PlusCircle, Newspaper, Sparkles, Clock, Trash2, BadgeCheck, AlertCircle, Images, ChevronRight, ChevronLeft, Video, Share2, Check, Flame, ThumbsUp, ThumbsDown, MessageCircle } from 'lucide-react';

function getProfileHref(item: any, authorProf: any) {
  if (!item?.author_id) return null;
  return authorProf?.username
    ? `/fast-browser/u/${authorProf.username}`
    : `/fast-browser/u/id/${item.author_id}`;
}

function getAuthorLabel(item: any, authorProf: any) {
  return (
    authorProf?.username
      ? `@${authorProf.username}`
      : authorProf?.full_name || item?.author_name || 'Community'
  );
}

function PosterIcon({
  profile,
  fallbackName,
  size = 'xl',
}: {
  profile: any;
  fallbackName?: string;
  size?: 'xl' | 'sm';
}) {
  const label = (profile?.username || profile?.full_name || fallbackName || 'A')
    .trim()
    .charAt(0)
    .toUpperCase();

  const dims =
    size === 'xl'
      ? 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl text-lg'
      : 'w-8 h-8 rounded-xl text-xs';

  if (profile?.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt={profile?.username || fallbackName || 'Poster'}
        className={`${dims} object-cover ring-2 ring-[#a9c47e] bg-[#141f12] shrink-0 shadow-lg shadow-black/70`}
      />
    );
  }

  return (
    <span
      className={`${dims} bg-[#182414] text-white ring-2 ring-[#8aa363] font-extrabold inline-flex items-center justify-center shrink-0 shadow-lg shadow-black/70`}
    >
      {label}
    </span>
  );
}

function FeaturedNewsSlider({
  slides,
  profilesMap,
  copiedId,
  onShare,
}: {
  slides: any[];
  profilesMap: Record<string, any>;
  copiedId: string | null;
  onShare: (item: any) => void;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [slides.length, index]);

  if (!slides.length) return null;

  const current = slides[index];
  const isCopied = copiedId === String(current.id);

  const prevSlide = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const nextSlide = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <section
      aria-label="Featured news slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      className="relative rounded-3xl border border-[#8aa363]/85 bg-black overflow-hidden shadow-2xl shadow-black/85"
    >
      {/* Floating top controls */}
      <div className="absolute top-0 inset-x-0 z-20 px-3 py-2 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#d5e8b2] drop-shadow">
          <Flame className="w-3.5 h-3.5 text-[#a9c47e]" />
          <span>Spotlight</span>
          <span className="text-[#b4c2a3] font-medium">
            {index + 1}/{slides.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous slide"
                className="p-1 rounded-lg bg-black/65 hover:bg-[#1a2817] border border-white/20 text-white backdrop-blur-sm transition"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next slide"
                className="p-1 rounded-lg bg-black/65 hover:bg-[#1a2817] border border-white/20 text-white backdrop-blur-sm transition"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onShare(current)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/65 hover:bg-[#22341e] border border-[#8aa363]/80 text-[11px] font-semibold text-white backdrop-blur-sm transition"
          >
            {isCopied ? <Check className="w-3 h-3 text-[#c5de9d]" /> : <Share2 className="w-3 h-3 text-[#c5de9d]" />}
            <span>{isCopied ? 'Copied' : 'Share'}</span>
          </button>
        </div>
      </div>

      {/* Right-to-left full-bleed track */}
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide) => {
            const sProf = slide.author_id ? profilesMap[slide.author_id] : null;
            const sHref = getProfileHref(slide, sProf);
            const sLabel = getAuthorLabel(slide, sProf);
            const sPhotos = Math.max(
              Array.isArray(slide.gallery_urls) ? slide.gallery_urls.length : 0,
              slide.image_url ? 1 : 0
            );

            return (
              <div key={slide.id} className="relative w-full h-44 sm:h-52 shrink-0 bg-[#070c06]">
                {/* Full background media with blurred ambient fill + uncropped foreground */}
                {slide.video_url ? (
                  <>
                    <video
                      src={slide.video_url}
                      muted
                      playsInline
                      preload="metadata"
                      className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-45 pointer-events-none"
                    />
                    <video
                      src={slide.video_url}
                      muted
                      playsInline
                      preload="metadata"
                      className="relative z-[1] w-full h-full object-contain"
                    />
                  </>
                ) : slide.image_url ? (
                  <>
                    <BrandLogo src={slide.image_url} alt="ABA Browser" />
                    <img
                      src={slide.image_url}
                      alt={slide.title}
                      className="relative z-[1] w-full h-full object-contain"
                    />
                  </>
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#0d150c]">
                    <Newspaper className="w-10 h-10 text-[#697e4e]" />
                  </div>
                )}

                {/* Readability overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#050805]/95 via-[#050805]/45 to-black/25 pointer-events-none" />

                {/* Media badge */}
                {slide.video_url ? (
                  <span className="absolute top-11 right-3 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 text-[10px] font-semibold text-white border border-white/20">
                    <Video className="w-3 h-3" /> Clip
                  </span>
                ) : sPhotos > 1 ? (
                  <span className="absolute top-11 right-3 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 text-[10px] font-semibold text-white border border-white/20">
                    <Images className="w-3 h-3" /> {sPhotos}
                  </span>
                ) : null}

                {/* Bottom overlay content */}
                <div className="absolute inset-x-0 bottom-0 z-10 p-3 pb-4 flex items-end justify-between gap-2.5">
                  <div className="flex items-end gap-2.5 min-w-0 flex-1">
                    {sHref ? (
                      <Link href={sHref} className="shrink-0">
                        <PosterIcon profile={sProf} fallbackName={slide.author_name} size="xl" />
                      </Link>
                    ) : (
                      <PosterIcon profile={sProf} fallbackName={slide.author_name} size="xl" />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#dce5d1]">
                        {sHref ? (
                          <Link href={sHref} className="font-bold text-white hover:underline truncate">
                            {sLabel}
                          </Link>
                        ) : (
                          <span className="font-bold text-white truncate">{sLabel}</span>
                        )}
                        {slide.status === 'approved' ? (
                          <BadgeCheck className="w-3 h-3 text-[#a7c47b] shrink-0" />
                        ) : (
                          <AlertCircle className="w-3 h-3 text-[#d9c27b] shrink-0" />
                        )}
                        <span className="text-[#b4c2a3] shrink-0">
                          {new Date(slide.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      <Link href={`/fast-browser/news/${slide.id}`} className="block">
                        <h1 className="text-sm sm:text-base font-extrabold text-white leading-tight line-clamp-1 drop-shadow">
                          {slide.title}
                        </h1>
                        {slide.content && (
                          <p className="text-[11px] text-[#dce5d1] line-clamp-1 drop-shadow">
                            {slide.content}
                          </p>
                        )}
                      </Link>
                    </div>
                  </div>

                  <Link
                    href={`/fast-browser/news/${slide.id}`}
                    className="inline-flex items-center gap-0.5 px-2.5 py-1.5 rounded-xl bg-[#27361f]/90 hover:bg-[#364b2b] border border-[#9bb572]/70 text-[11px] font-semibold text-white shrink-0 backdrop-blur-sm transition"
                  >
                    Open <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating bottom dots */}
      {slides.length > 1 && (
        <div className="absolute bottom-1.5 inset-x-0 z-20 flex items-center justify-center gap-1.5 pointer-events-none">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`pointer-events-auto h-1 rounded-full transition-all ${
                i === index ? 'w-5 bg-[#c5de9d]' : 'w-1.5 bg-white/40 hover:bg-white/70'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function ChannelFeedRow({
  item,
  profilesMap,
  userId,
  copiedId,
  onShare,
  onDelete,
}: {
  item: any;
  profilesMap: Record<string, any>;
  userId: string | null;
  copiedId: string | null;
  onShare: (item: any) => void;
  onDelete: (table: 'news_posts' | 'events', id: string) => void;
}) {
  const id = String(item.id);
  const isVerified = item.status === 'approved';
  const canDelete = Boolean(userId && userId === item.author_id);
  const authorProf = item.author_id ? profilesMap[item.author_id] : null;
  const profileHref = getProfileHref(item, authorProf);
  const authorLabel = getAuthorLabel(item, authorProf);
  const isCopied = copiedId === id;
  const [hiddenLocally, setHiddenLocally] = useState(false);
  const [vote, setVote] = useState<'like' | 'dislike' | null>(null);
  const [likeCount, setLikeCount] = useState<number>(Number(item.likes_count ?? item.like_count ?? 0));
  const [dislikeCount, setDislikeCount] = useState<number>(Number(item.dislikes_count ?? item.dislike_count ?? 0));
  const [commentCount, setCommentCount] = useState<number>(Number(item.comments_count ?? item.comment_count ?? 0));
  useEffect(() => {
    let active = true;
    supabase
      .from('news_comments')
      .select('id', { count: 'exact', head: true })
      .eq('news_id', String(item.id))
      .then(({ count, error }) => {
        if (!error && typeof count === 'number' && active) setCommentCount(count);
      });
    return () => { active = false; };
  }, [item.id]);
  const [voterKey, setVoterKey] = useState<string>('');
  const [voterUserId, setVoterUserId] = useState<string | null>(null);
  const [voteAuthMsg, setVoteAuthMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const newsId = String(item.id);
    const localVoteKey = `aba_vote_${newsId}`;

    const resolveVoterAndLoad = async () => {
      let key = '';
      let uid: string | null = null;
      try {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.id) {
          uid = data.user.id;
          key = `user:${data.user.id}`;
        }
      } catch {}

      if (!key) {
        try {
          let anon = localStorage.getItem('aba_voter_anon_id');
          if (!anon) {
            anon = `anon_${Math.random().toString(36).slice(2, 12)}`;
            localStorage.setItem('aba_voter_anon_id', anon);
          }
          key = `anon:${anon}`;
        } catch {
          key = 'anon:default';
        }
      }

      if (!active) return;
      setVoterKey(key);
      setVoterUserId(uid);

      try {
        const { data: rows, error } = await supabase
          .from('news_votes')
          .select('voter_key, vote')
          .eq('news_id', newsId);

        if (!error && Array.isArray(rows) && active) {
          let likes = 0;
          let dislikes = 0;
          let mine: 'like' | 'dislike' | null = null;
          for (const r of rows) {
            if (r.vote === 'like') likes += 1;
            if (r.vote === 'dislike') dislikes += 1;
            if (r.voter_key === key && (r.vote === 'like' || r.vote === 'dislike')) {
              mine = r.vote;
            }
          }
          setLikeCount(likes);
          setDislikeCount(dislikes);
          setVote(mine);
          return;
        }
      } catch {}

      try {
        const saved = localStorage.getItem(localVoteKey);
        if (active && (saved === 'like' || saved === 'dislike')) setVote(saved);
      } catch {}
    };

    resolveVoterAndLoad();
    return () => { active = false; };
  }, [item.id]);

  const toggleVote = async (next: 'like' | 'dislike') => {
    const newsId = String(item.id);
    let uid = voterUserId;
    if (!uid) {
      try {
        const { data } = await supabase.auth.getUser();
        uid = data?.user?.id ?? null;
        if (uid) {
          setVoterUserId(uid);
          setVoterKey(`user:${uid}`);
        }
      } catch {}
    }

    if (!uid) {
      setVoteAuthMsg('Sign in first to like or comment.');
      return;
    }

    setVoteAuthMsg(null);
    const key = `user:${uid}`;
    const prevVote = vote;
    const nextVote: 'like' | 'dislike' | null = prevVote === next ? null : next;

    setVote(nextVote);
    setLikeCount((c) => Math.max(0, c + (nextVote === 'like' ? 1 : 0) - (prevVote === 'like' ? 1 : 0)));
    setDislikeCount((c) => Math.max(0, c + (nextVote === 'dislike' ? 1 : 0) - (prevVote === 'dislike' ? 1 : 0)));

    try {
      if (nextVote === null) localStorage.removeItem(`aba_vote_${newsId}:${uid}`);
      else localStorage.setItem(`aba_vote_${newsId}:${uid}`, nextVote);
    } catch {}

    try {
      if (nextVote === null) {
        await supabase.from('news_votes').delete().eq('news_id', newsId).eq('voter_key', key);
      } else {
        await supabase.from('news_votes').upsert(
          {
            news_id: newsId,
            voter_key: key,
            user_id: uid,
            vote: nextVote,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'news_id,voter_key' }
        );
      if (nextVote === 'like') {
        const authorId = item?.author_id || item?.user_id || '';
        if (authorId && authorId !== uid) {
          await notifyUserEvent({ kind: 'like', recipientId: String(authorId), title: 'New like on your post', body: `Someone liked "${item?.title || 'your post'}".`, linkUrl: `/fast-browser/news/${newsId}` });
        }
      }
      }
    } catch {}
  };
  const [mediaIdx, setMediaIdx] = useState(0);
  const mediaList: Array<{ type: 'video' | 'image'; url: string }> = [];
  const seenMedia = new Set<string>();
  const addMedia = (type: 'video' | 'image', raw: any) => {
    const u = typeof raw === 'string' ? raw.trim() : '';
    if (!u || seenMedia.has(u)) return;
    seenMedia.add(u);
    mediaList.push({ type, url: u });
  };
  addMedia('video', item.video_url);
  if (Array.isArray(item.gallery_urls)) item.gallery_urls.forEach((u: any) => addMedia('image', u));
  addMedia('image', item.image_url);
  const activeMedia = mediaList[mediaIdx] ?? mediaList[0] ?? null;
  const photoCount = Math.max(
    Array.isArray(item.gallery_urls) ? item.gallery_urls.length : 0,
    item.image_url ? 1 : 0
  );

  if (hiddenLocally) return null;

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-[#2b3b24] hover:border-[#6e874c] bg-[#080d07] transition shadow-lg shadow-black/40">
      {/* Author header */}
      {(() => {
        const avatar =
          authorProf?.avatar_url ||
          item.author_avatar ||
          item.avatar_url ||
          item.profile_image ||
          item.author_image ||
          null;
        const label = String(authorLabel || item.author_name || 'reporter').trim();
        const handle = label.startsWith('@') ? label : `@${label.replace(/^@/, '')}`;
        const content = (
          <div className="flex items-center gap-2.5 border-b border-[#24321e] bg-[#0a1009] px-3.5 py-2.5">
            {avatar ? (
              <img
                src={String(avatar)}
                alt={handle}
                className="h-7 w-7 rounded-full object-cover border border-[#6e874c]/60 bg-[#131d10]"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full border border-[#6e874c]/60 bg-[#2f3e22] text-xs font-bold text-[#c8e09e]">
                {handle.replace(/^@/, '').slice(0, 1).toUpperCase() || 'R'}
              </div>
            )}
            <span className="text-xs font-semibold text-[#dce8cb] truncate">{handle}</span>
          </div>
        );
        return profileHref ? <Link href={profileHref}>{content}</Link> : content;
      })()}
      {/* Auto-fit full media box (shows full image without cropping) */}
      <div className="relative w-full overflow-hidden bg-[#070c06]">
        <div className="relative flex w-full items-center justify-center">
          <Link href={`/fast-browser/news/${item.id}`} className="flex w-full items-center justify-center">
            {activeMedia?.type === 'video' ? (
              <video
                src={activeMedia.url}
                controls
                playsInline
                preload="metadata"
                className="w-full h-auto max-h-[520px] object-contain"
              />
            ) : activeMedia?.type === 'image' ? (
              <img
                src={activeMedia.url}
                alt={item.title}
                className="w-full h-auto max-h-[520px] object-contain"
              />
            ) : (
              <div className="flex h-48 w-full items-center justify-center bg-[#131d10]">
                <Newspaper className="h-10 w-10 text-[#697e4e]" />
              </div>
            )}
          </Link>
          {mediaList.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setMediaIdx((i) => (i - 1 + mediaList.length) % mediaList.length);
                }}
                aria-label="Previous attachment"
                className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/75 px-2.5 py-1.5 text-xs font-bold text-white border border-white/20"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setMediaIdx((i) => (i + 1) % mediaList.length);
                }}
                aria-label="Next attachment"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/75 px-2.5 py-1.5 text-xs font-bold text-white border border-white/20"
              >
                ›
              </button>
            </>
          )}
        </div>

        {/* Subtle bottom scrim */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

        {/* Optional compact media badge in top-right */}
        {(item.video_url || photoCount > 1) && (
          <div className="pointer-events-none absolute top-3 right-3">
            {item.video_url ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-white border border-white/20 backdrop-blur-sm">
                <Video className="h-3 w-3" /> Clip
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-white border border-white/20 backdrop-blur-sm">
                <Images className="h-3 w-3" /> {mediaList.length || photoCount}
              </span>
            )}
          </div>
        )}

        {/* Title ONLY in dark army green */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3">
          <Link href={`/fast-browser/news/${item.id}`} className="pointer-events-auto inline-block max-w-full">
            <h3 className="inline-block rounded-xl bg-[#e8ede1]/95 px-3.5 py-2 text-sm sm:text-base font-extrabold leading-snug text-[#2f3e22] shadow-md backdrop-blur-sm line-clamp-2">
              {item.title}
            </h3>
          </Link>
        </div>
      </div>

      {/* X-style single-row action bar: Like, Dislike, Comment, Delete, Share */}
      <div className="flex items-center justify-between gap-2 border-t border-[#24321e] bg-[#080d07] px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => toggleVote('like')}
            aria-label="Like"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
              vote === 'like'
                ? 'bg-[#2f3e22] text-[#c8e09e] border border-[#6e874c]'
                : 'text-[#b4c2a3] hover:bg-[#162213] hover:text-white border border-transparent'
            }`}
          >
            <ThumbsUp className="h-4 w-4" />
            <span>{likeCount}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleVote('dislike')}
            aria-label="Dislike"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium transition ${
              vote === 'dislike'
                ? 'bg-[#321717] text-[#f29b9b] border border-[#5c2b2b]'
                : 'text-[#b4c2a3] hover:bg-[#162213] hover:text-white border border-transparent'
            }`}
          >
            <ThumbsDown className="h-4 w-4" />
            <span>{dislikeCount}</span>
          </button>

          <Link
            href={`/fast-browser/news/${item.id}#comments`}
            aria-label="Add comment"
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#b4c2a3] hover:bg-[#162213] hover:text-white border border-transparent transition"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{commentCount}</span>
          </Link>

          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete('news_posts', item.id)}
              aria-label="Delete"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#f29b9b] hover:bg-[#321717] transition"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      {voteAuthMsg && (
        <div className="mx-3.5 mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#6e874c]/60 bg-[#121c0e] px-3 py-2 text-xs text-[#dce8cb]">
          <span>{voteAuthMsg}</span>
          <button
            type="button"
            onClick={() => setVoteAuthMsg(null)}
            className="text-[11px] font-semibold text-[#c8e09e] underline"
          >
            Dismiss
          </button>
        </div>
      )}

                  <PostViewCounter
            postId={String(item.id)}
            trackOnVisible
            initialViews={Number(item?.views_count ?? item?.view_count ?? 0)}
            className="rounded-full border border-[#2b3b24] bg-[#0e170b] px-2.5 py-1 text-[#dce8cb]"
          />
<button
          type="button"
          onClick={() => onShare(item)}
          aria-label="Share news"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#6e874c]/80 bg-[#2f3e22] hover:bg-[#3d522b] px-3.5 py-1.5 text-xs font-semibold text-white transition"
        >
          {isCopied ? <Check className="h-3.5 w-3.5 text-[#c8e09e]" /> : <Share2 className="h-3.5 w-3.5 text-[#c8e09e]" />}
          <span>{isCopied ? 'Copied' : 'Share'}</span>
        </button>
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isAdmin = (user?.email || '').toLowerCase() === 'honourmoses@gmail.com';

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
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  const sliderSlides = useMemo(() => {
    const selected = news.filter(
      (n) =>
        Boolean(n.is_slider || n.is_featured || n.featured) ||
        n.author_role === 'admin' ||
        Boolean(n.is_admin)
    );
    if (selected.length > 0) return selected;
    const approved = news.filter((n) => n.status === 'approved');
    return approved.length > 0 ? approved : news;
  }, [news]);

  async function handleShare(item: any) {
    const prof = item.author_id ? profilesMap[item.author_id] : null;
    const uname = (prof?.username || item.author_name || 'user').toString().toLowerCase().replace(/[^a-z0-9]+/g, '');
    const titleSlug = (item.title || 'story').toString().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 36);
    const shareUrl = `${window.location.origin}/fast-browser/news/${item.id}?by=${encodeURIComponent(uname)}&t=${encodeURIComponent(titleSlug)}`;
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

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  return (
    <main className="min-h-screen bg-[#050805] text-white pb-24 sm:pb-12">
      <header className="sticky top-0 z-20 bg-[#050805]/92 backdrop-blur-xl border-b border-[#24321e]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            {settings?.logo_url ? (
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#9ec26b] bg-[#162112] shadow-[0_0_18px_rgba(158,194,107,0.32)] ring-1 ring-[#c8e09e]/40"><BrandLogo src={settings.logo_url} alt="Logo" /></div>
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
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                className="inline-flex items-center gap-1.5 bg-[#0e150c] hover:bg-[#182315] border border-[#6e874c]/80 transition text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl text-white"
              >
                Menu
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-[#0d150c] border border-[#5a7341]/85 shadow-2xl shadow-black/90 p-1.5 z-50 space-y-1">
                  <Link
                    href="/fast-browser/profile"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs font-semibold text-white hover:bg-[#1c2b19]"
                  >
                    Profile
                  </Link>
                  <Link
                    href="/fast-browser"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs font-semibold text-[#c5de9d] hover:bg-[#1c2b19]"
                  >
                    Fast News
                  </Link>
                  <Link
                    href="/fast-browser/events"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs font-semibold text-white hover:bg-[#1c2b19]"
                  >
                    Events
                  </Link>
                  <Link
                    href="/fast-browser/submit"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs font-semibold text-white hover:bg-[#1c2b19]"
                  >
                    Post News
                  </Link>
                  <Link
                    href="/privacy-policy"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs font-semibold text-[#dce5d1] hover:bg-[#1c2b19] border-t border-[#24321e]"
                  >
                    Privacy Policy
                  </Link>
                  <Link
                    href="/"
                    onClick={() => setMenuOpen(false)}
                    className="block px-3 py-2 rounded-xl text-xs font-semibold text-[#dce5d1] hover:bg-[#1c2b19]"
                  >
                    Home
                  </Link>
                  {isAdmin && (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="block px-3 py-2 rounded-xl text-xs font-bold text-[#a9c47e] hover:bg-[#1c2b19] border-t border-[#24321e]"
                    >
                      Admin Panel
                    </Link>
                  )}
                  {user ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await supabase.auth.signOut();
                        setMenuOpen(false);
                        setUser(null);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#f29b9b] hover:bg-[#231414] border-t border-[#24321e]"
                    >
                      Sign Out
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await supabase.auth.signInWithOAuth({
                          provider: 'google',
                          options: { redirectTo: getSafeOAuthRedirect('/fast-browser/profile') },
                        });
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#c5de9d] hover:bg-[#1c2b19] border-t border-[#24321e]"
                    >
                      Sign In with Gmail
                    </button>
                  )}
                </div>
              )}
            </div>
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
          <section className="lg:col-span-2 space-y-4">
            <SpotlightSlider
  items={news || []}
  profilesMap={profilesMap || {}}
  copiedId={copiedId}
  onShare={handleShare}
  autoPlayMs={3000}
/>
<AdminSpotlightManager onChanged={loadAll} />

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
              {news.filter((n: any) => !n?.spotlight_only).map((item) => (
                <ChannelFeedRow
                  key={item.id}
                  item={item}
                  profilesMap={profilesMap}
                  userId={user?.id || null}
                  copiedId={copiedId}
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
                          <img src={ev.image_url} alt={ev.title} className="w-full h-full object-contain bg-black" />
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
                          <PosterIcon profile={orgProf} fallbackName={ev.author_name} size="sm" />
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
          <SiteFooter />
      </main>
  );
}