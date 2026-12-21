'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Newspaper, Search, User, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface PostHit {
  id: string | number;
  title?: string;
  summary?: string;
}

interface UserHit {
  id: string;
  username?: string;
  full_name?: string;
  avatar_url?: string;
}

export default function FloatingSearchButton() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [posts, setPosts] = useState<PostHit[]>([]);
  const [users, setUsers] = useState<UserHit[]>([]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim().replace(/^@/, '');
    if (!q) {
      setPosts([]);
      setUsers([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const safe = q.replace(/[%_,]/g, '');
        const [{ data: postRows }, { data: userRows }] = await Promise.all([
          supabase
            .from('news')
            .select('id, title, summary')
            .or(`title.ilike.%${safe}%,summary.ilike.%${safe}%`)
            .order('created_at', { ascending: false })
            .limit(6),
          supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .or(`username.ilike.%${safe}%,full_name.ilike.%${safe}%`)
            .limit(6),
        ]);

        if (!cancelled) {
          setPosts(Array.isArray(postRows) ? postRows : []);
          setUsers(Array.isArray(userRows) ? userRows : []);
        }
      } catch {
        if (!cancelled) {
          setPosts([]);
          setUsers([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search posts and usernames"
        title="Search posts & usernames"
        className="fixed bottom-24 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[#8fb063] bg-[#4d6834] text-white shadow-xl transition hover:scale-105 hover:bg-[#5d7b40]"
      >
        <Search className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-14">
          <div className="w-full max-w-lg rounded-2xl border border-[#7d9956] bg-[#0e170b] p-4 text-white shadow-2xl">
            <div className="flex items-center gap-2 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2">
              <Search className="h-4 w-4 text-[#c8e09e]" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search posts or @username..."
                className="w-full bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setQuery('');
                }}
                className="text-slate-400 hover:text-white"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 max-h-80 overflow-y-auto space-y-3">
              {loading && <p className="text-xs text-[#b7c7a5]">Searching...</p>}

              {!loading && query.trim() && users.length === 0 && posts.length === 0 && (
                <p className="text-xs text-slate-400">No matching posts or usernames.</p>
              )}

              {users.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#b7c7a5]">
                    Users
                  </p>
                  {users.map((u) => (
                    <Link
                      key={u.id}
                      href={u.username ? `/fast-browser/u/${encodeURIComponent(u.username)}` : `/fast-browser/u/id/${u.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl border border-[#24321e] bg-[#070c06] px-3 py-2 text-xs hover:border-[#7d9956]"
                    >
                      <User className="h-4 w-4 text-[#c8e09e] shrink-0" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">
                          {u.full_name || u.username || 'User'}
                        </p>
                        {u.username && (
                          <p className="truncate text-[11px] text-[#9cb575]">@{u.username}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {posts.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#b7c7a5]">
                    Posts
                  </p>
                  {posts.map((p) => (
                    <Link
                      key={String(p.id)}
                      href={`/fast-browser/news/${p.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-2.5 rounded-xl border border-[#24321e] bg-[#070c06] px-3 py-2 text-xs hover:border-[#7d9956]"
                    >
                      <Newspaper className="mt-0.5 h-4 w-4 text-[#c8e09e] shrink-0" />
                      <div className="min-w-0">
                        <p className="line-clamp-1 font-semibold text-white">
                          {p.title || `Post ${p.id}`}
                        </p>
                        {p.summary && (
                          <p className="line-clamp-1 text-[11px] text-slate-400">{p.summary}</p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
