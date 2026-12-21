'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Flame, Share2, Check, BadgeCheck } from 'lucide-react';

type Props = {
  items: any[];
  profilesMap?: Record<string, any>;
  hiddenIds?: Set<string>;
  copiedId?: string | null;
  onShare?: (item: any) => void;
  autoPlayMs?: number;
};

export default function SpotlightSlider({
  items,
  profilesMap = {},
  hiddenIds = new Set<string>(),
  copiedId = null,
  onShare,
  autoPlayMs = 3000,
}: Props) {
  const slides = useMemo(() => {
    const visible = items.filter((item) => !hiddenIds.has(String(item.id)));
    const flagged = visible.filter((item) => item.is_spotlight || item.spotlight_only);
    return (flagged.length > 0 ? flagged : visible).sort((a, b) => {
      const ao = Number(a.spotlight_order ?? 0);
      const bo = Number(b.spotlight_order ?? 0);
      if (ao !== bo) return ao - bo;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });
  }, [items, hiddenIds]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;
  const wrap = (next: number) => (count === 0 ? 0 : ((next % count) + count) % count);

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => wrap(prev + 1));
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [count, paused, autoPlayMs]);

  useEffect(() => {
    if (index >= count && count > 0) setIndex(0);
  }, [count, index]);

  if (count === 0) return null;

  const current = slides[wrap(index)];
  const currentId = String(current.id);
  const isCopied = copiedId === currentId;

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-[#3a522c] bg-[#0b1308]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2 font-semibold text-[#c5de9d]">
          <Flame className="w-4 h-4" />
          <span>Spotlight</span>
          <span className="text-slate-400 font-normal">
            {wrap(index) + 1}/{count} · ∞
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => setIndex((prev) => wrap(prev - 1))}
                aria-label="Previous spotlight slide"
                className="p-1.5 rounded-lg bg-black/60 hover:bg-[#22341e] border border-white/15 text-white"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => wrap(prev + 1))}
                aria-label="Next spotlight slide"
                className="p-1.5 rounded-lg bg-black/60 hover:bg-[#22341e] border border-white/15 text-white"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {onShare && (
            <button
              type="button"
              onClick={() => onShare(current)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/65 hover:bg-[#22341e] border border-[#8aa363]/80 text-[11px] font-semibold text-white"
            >
              {isCopied ? <Check className="w-3 h-3 text-[#c5de9d]" /> : <Share2 className="w-3 h-3 text-[#c5de9d]" />}
              <span>{isCopied ? 'Copied' : 'Share'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${wrap(index) * 100}%)` }}
        >
          {slides.map((slide) => {
            const media = slide.image_url || (Array.isArray(slide.gallery_urls) ? slide.gallery_urls[0] : null);

            return (
              <div key={String(slide.id)} className="min-w-full relative">
                <Link href={`/fast-browser/news/${slide.id}`} className="block relative h-64 sm:h-80 w-full bg-[#070c06]">
                  {media ? (
                    <img
                      src={media}
                      alt={slide.title || 'Spotlight post'}
                      className="w-full h-full object-contain p-2"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#1b2b15] to-[#080d07]" />
                  )}

                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

                  <div className="pointer-events-none absolute inset-x-3.5 bottom-3.5">
                    <h2 className="inline-block max-w-full rounded-xl bg-[#e8ede1]/95 px-3.5 py-2 text-sm sm:text-base font-extrabold leading-snug text-[#2f3e22] shadow-md backdrop-blur-sm line-clamp-2">
                      {slide.title}
                    </h2>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      {count > 1 && (
        <div className="flex items-center justify-center gap-1.5 py-2 bg-[#080d07]">
          {slides.map((s, i) => (
            <button
              key={String(s.id)}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === wrap(index) ? 'w-5 bg-[#c5de9d]' : 'w-1.5 bg-white/30 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
