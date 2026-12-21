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
  const [views, setViews] = useState<number>(Number(initialViews ?? 0));
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const sentRef = useRef(false);

  useEffect(() => {
    setViews(Number(initialViews ?? 0));
    sentRef.current = false;
  }, [initialViews, postId]);

  const sendView = (signal?: AbortSignal, onDone?: (d: any) => void) => {
    if (!postId || sentRef.current) return;
    sentRef.current = true;

    const alreadySeen = hasDeviceSeen(postId);
    if (alreadySeen) {
      fetch(`/api/views?id=${encodeURIComponent(postId)}`, { cache: 'no-store', signal })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => onDone?.(d))
        .catch(() => {});
      return;
    }

    markDeviceSeen(postId);
    setViews((v) => v + 1);

    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: postId }),
      signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => onDone?.(d))
      .catch(() => {});
  };

  useEffect(() => {
    if (!postId || !incrementOnMount) return;
    const controller = new AbortController();
    let active = true;

    sendView(controller.signal, (d) => {
      if (active && typeof d?.viewsCount === 'number') setViews(d.viewsCount);
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, [postId, incrementOnMount]);

  useEffect(() => {
    if (!postId || !trackOnVisible || incrementOnMount) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const controller = new AbortController();
    let active = true;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          timer = setTimeout(() => {
            sendView(controller.signal, (d) => {
              if (active && typeof d?.viewsCount === 'number') setViews(d.viewsCount);
            });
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
      active = false;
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
