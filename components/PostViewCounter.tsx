'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';

interface PostViewCounterProps {
  postId: string;
  initialViews?: number | null;
  incrementOnMount?: boolean;
  trackOnVisible?: boolean;
  className?: string;
}

function formatViews(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.max(0, count));
}

function hasDeviceSeen(postId: string): boolean {
  try {
    return localStorage.getItem(`aba_dev_viewed_${postId}`) === '1';
  } catch {
    return false;
  }
}

function markDeviceSeen(postId: string) {
  try {
    localStorage.setItem(`aba_dev_viewed_${postId}`, '1');
  } catch {}
}

export default function PostViewCounter({
  postId,
  initialViews = 0,
  incrementOnMount = false,
  trackOnVisible = false,
  className = '',
}: PostViewCounterProps) {
  const initialNum = Math.max(0, Number(initialViews ?? 0));
  const [views, setViews] = useState<number>(initialNum);
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const sentRef = useRef(false);
  const viewsRef = useRef(initialNum);

  const applyViews = (next: number) => {
    const safe = Math.max(0, Number(next) || 0);
    viewsRef.current = safe;
    setViews(safe);
  };

  useEffect(() => {
    sentRef.current = false;
    const nextInit = Math.max(0, Number(initialViews ?? 0));
    // Never let a stale parent 0 wipe out a view we already counted in this session
    if (nextInit > viewsRef.current || viewsRef.current === 0) {
      applyViews(nextInit);
    }
  }, [initialViews, postId]);

  const sendView = (signal?: AbortSignal) => {
    if (!postId || sentRef.current) return;
    sentRef.current = true;

    const alreadySeen = hasDeviceSeen(postId);
    if (alreadySeen) {
      fetch(`/api/views?id=${encodeURIComponent(postId)}`, { cache: 'no-store', signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (typeof d?.viewsCount === 'number' && d.viewsCount >= viewsRef.current) {
            applyViews(d.viewsCount);
          }
        })
        .catch(() => {});
      return;
    }

    const optimistic = viewsRef.current + 1;
    applyViews(optimistic);

    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: postId }),
      signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (typeof d?.viewsCount !== 'number') return;
        if (d.counted === true) {
          markDeviceSeen(postId);
          applyViews(Math.max(d.viewsCount, optimistic));
        } else if (d.viewsCount > 0 || viewsRef.current <= 1) {
          // If RPC isn't deployed yet and returned 0, keep optimistic 1 instead of snapping to 0
          applyViews(d.viewsCount === 0 && optimistic === 1 ? 1 : d.viewsCount);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!postId || !incrementOnMount) return;
    const controller = new AbortController();
    sendView(controller.signal);
    return () => controller.abort();
  }, [postId, incrementOnMount]);

  useEffect(() => {
    if (!postId || !trackOnVisible || incrementOnMount) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const controller = new AbortController();

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && !sentRef.current) {
          timer = setTimeout(() => {
            observer.disconnect();
            sendView(controller.signal);
          }, 800);
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
      controller.abort();
    };
  }, [postId, trackOnVisible, incrementOnMount]);

  return (
    <span
      ref={rootRef}
      className={`inline-flex items-center gap-1 text-xs text-[#b7c7a5] ${className}`}
      title={`${views.toLocaleString()} views`}
    >
      <Eye className="h-3.5 w-3.5 text-[#9cb575]" />
      <span>{formatViews(views)}</span>
    </span>
  );
}
