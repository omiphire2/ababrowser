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
  const inFlightRef = useRef(false);
  const completedRef = useRef(false);
  const viewsRef = useRef(initialNum);

  const applyViews = (next: number, allowLower = false) => {
    const safe = Math.max(0, Number(next) || 0);
    if (!allowLower && safe < viewsRef.current) return;
    viewsRef.current = safe;
    setViews(safe);
  };

  useEffect(() => {
    completedRef.current = false;
    inFlightRef.current = false;
    const nextInit = Math.max(0, Number(initialViews ?? 0));
    if (nextInit > viewsRef.current) {
      applyViews(nextInit, true);
    }
  }, [initialViews, postId]);

  const syncOrRecordView = async () => {
    if (!postId || inFlightRef.current || completedRef.current) return;
    inFlightRef.current = true;

    const alreadySeen = hasDeviceSeen(postId);

    try {
      if (alreadySeen) {
        const res = await fetch(`/api/views?id=${encodeURIComponent(postId)}`, {
          cache: 'no-store',
          credentials: 'include',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data?.viewsCount === 'number') {
          applyViews(data.viewsCount, true);
          completedRef.current = true;
        }
        return;
      }

      const optimistic = viewsRef.current + 1;
      applyViews(optimistic);

      const res = await fetch('/api/views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ id: postId }),
      });
      if (!res.ok) {
        applyViews(Math.max(0, optimistic - 1), true);
        return;
      }

      const data = await res.json();
      markDeviceSeen(postId);
      completedRef.current = true;

      if (typeof data?.viewsCount === 'number') {
        if (data.counted === true) {
          applyViews(Math.max(data.viewsCount, optimistic));
        } else {
          applyViews(data.viewsCount, true);
        }
      }
    } catch {
      // Do not lock completedRef on network failure so a later visibility/mount can retry.
    } finally {
      inFlightRef.current = false;
    }
  };

  useEffect(() => {
    if (!postId || !incrementOnMount) return;
    void syncOrRecordView();
  }, [postId, incrementOnMount]);

  useEffect(() => {
    if (!postId || !trackOnVisible || incrementOnMount) return;
    const pill = rootRef.current;
    if (!pill || typeof IntersectionObserver === 'undefined') return;

    const target: Element = pill.closest('article') || pill;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        if (completedRef.current || inFlightRef.current) return;
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !timer) {
          timer = setTimeout(() => {
            timer = null;
            void syncOrRecordView();
          }, 600);
        } else if (!visible && timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px 120px 0px' }
    );

    observer.observe(target);
    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [postId, trackOnVisible, incrementOnMount]);

  return (
    <span
      ref={rootRef}
      className={`inline-flex items-center gap-1 text-xs tabular-nums ${className}`}
      title={`${views} views`}
    >
      <Eye className="w-3.5 h-3.5 shrink-0" />
      <span>{formatViews(views)}</span>
    </span>
  );
}
