'use client';

import BrandLogo from '@/components/BrandLogo';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface MediaEntry {
  type: 'video' | 'image';
  url: string;
}

export default function NewsMediaGallery({
  title,
  videoUrl,
  imageUrl,
  galleryUrls,
}: {
  title: string;
  videoUrl?: string | null;
  imageUrl?: string | null;
  galleryUrls?: string[] | null;
}) {
  const entries: MediaEntry[] = [];
  const seen = new Set<string>();

  const pushUnique = (type: 'video' | 'image', raw?: string | null) => {
    const url = typeof raw === 'string' ? raw.trim() : '';
    if (!url || seen.has(url)) return;
    seen.add(url);
    entries.push({ type, url });
  };

  pushUnique('video', videoUrl);
  if (Array.isArray(galleryUrls)) {
    for (const u of galleryUrls) pushUnique('image', u);
  }
  pushUnique('image', imageUrl);

  const [idx, setIdx] = useState(0);

  if (entries.length === 0) return null;

  const current = entries[idx] ?? entries[0];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#070c06]">
      {current.type === 'video' ? (
        <video
          src={current.url}
          controls
          playsInline
          preload="metadata"
          className="w-full max-h-[520px] object-contain bg-black"
        />
      ) : (
        <img
          src={current.url}
          alt={title}
          className="w-full max-h-[520px] object-contain mx-auto"
        />
      )}

      {entries.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setIdx((i) => (i - 1 + entries.length) % entries.length)}
            aria-label="Previous media"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/75 p-2 text-white border border-white/20 hover:bg-black"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIdx((i) => (i + 1) % entries.length)}
            aria-label="Next media"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/75 p-2 text-white border border-white/20 hover:bg-black"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="flex items-center justify-center gap-1.5 py-2.5 bg-[#080d07] border-t border-[#24321e]">
            {entries.map((entry, i) => (
              <button
                key={`${entry.type}-${entry.url}`}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Media ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === idx ? 'w-5 bg-[#c8e09e]' : 'w-2 bg-white/30'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
