'use client';

import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';

interface PostViewCounterProps {
  postId: string;
  initialViews?: number | null;
  incrementOnMount?: boolean;
  className?: string;
}

function formatViews(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.max(0, count));
}

export default function PostViewCounter({
  postId,
  initialViews = 0,
  incrementOnMount = false,
  className = '',
}: PostViewCounterProps) {
  const [views, setViews] = useState<number>(Number(initialViews ?? 0));

  useEffect(() => {
    setViews(Number(initialViews ?? 0));
  }, [initialViews, postId]);

  useEffect(() => {
    if (!postId || !incrementOnMount) return;

    const controller = new AbortController();
    let active = true;
    const storageKey = `aba_viewed_post_${postId}`;

    let alreadyViewed = false;
    try {
      alreadyViewed = sessionStorage.getItem(storageKey) === '1';
    } catch {}

    if (alreadyViewed) {
      fetch(`/api/views?id=${encodeURIComponent(postId)}`, {
        cache: 'no-store',
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (active && typeof d?.viewsCount === 'number') setViews(d.viewsCount);
        })
        .catch(() => {});

      return () => {
        active = false;
        controller.abort();
      };
    }

    try {
      sessionStorage.setItem(storageKey, '1');
    } catch {}

    setViews((v) => v + 1);

    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: postId }),
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (active && typeof d?.viewsCount === 'number') setViews(d.viewsCount);
      })
      .catch(() => {});

    return () => {
      active = false;
      controller.abort();
    };
  }, [postId, incrementOnMount]);

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs text-[#b7c7a5] ${className}`}
      title={`${views.toLocaleString()} views`}
    >
      <Eye className="h-3.5 w-3.5 text-[#9cb575]" />
      <span>{formatViews(views)}</span>
    </span>
  );
}
