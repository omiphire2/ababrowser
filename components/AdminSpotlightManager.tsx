'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const ADMIN_EMAIL = 'honourmoses@gmail.com';

export default function AdminSpotlightManager({ onChanged }: { onChanged?: () => void }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = async () => {
    const { data: u } = await supabase.auth.getUser();
    const email = u?.user?.email?.toLowerCase();
    setIsAdmin(email === ADMIN_EMAIL);
    setUserId(u?.user?.id ?? null);
    if (email !== ADMIN_EMAIL) return;

    const { data } = await supabase
      .from('news_posts')
      .select('id,title,content,image_url,status,is_spotlight,spotlight_only,spotlight_order,created_at')
      .order('created_at', { ascending: false })
      .limit(40);
    setPosts(data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  if (!isAdmin) return null;

  const updateFlags = async (
    id: string,
    patch: { is_spotlight?: boolean; spotlight_only?: boolean; spotlight_order?: number }
  ) => {
    const { error } = await supabase.from('news_posts').update(patch).eq('id', id);
    setMsg(error ? error.message : 'Spotlight updated.');
    await load();
    onChanged?.();
  };

  const createSliderOnlyPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !userId) return;
    const { error } = await supabase.from('news_posts').insert({
      author_id: userId,
      title: title.trim(),
      content: content.trim() || null,
      image_url: imageUrl.trim() || null,
      status: 'approved',
      is_spotlight: true,
      spotlight_only: true,
      spotlight_order: 0,
    });
    if (error) return setMsg(error.message);
    setTitle('');
    setContent('');
    setImageUrl('');
    setMsg('Published directly to Spotlight slider alone.');
    await load();
    onChanged?.();
  };

  return (
    <section className="rounded-2xl border border-[#5a7341] bg-[#0b1308] p-4 space-y-4 text-xs text-white">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-[#c5de9d]">Admin Spotlight Controls</h3>
        {msg && <span className="text-emerald-300">{msg}</span>}
      </div>

      <form onSubmit={createSliderOnlyPost} className="grid gap-2 sm:grid-cols-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Slider-only title"
          className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 outline-none"
        />
        <input
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Short caption"
          className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 outline-none"
        />
        <input
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="Image URL (optional)"
          className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 outline-none"
        />
        <button type="submit" className="rounded-xl bg-[#364b2b] hover:bg-[#466138] border border-[#9bb572]/70 font-semibold px-3 py-2">
          Add Slider-Only Post
        </button>
      </form>

      <div className="max-h-60 overflow-y-auto divide-y divide-white/10 rounded-xl border border-white/10 bg-black/40">
        {posts.map((p) => (
          <div key={p.id} className="p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="font-semibold truncate">{p.title || p.id}</div>
              <div className="text-[11px] text-slate-400">
                {p.spotlight_only ? 'Slider only' : p.is_spotlight ? 'In slider + feed' : 'Feed only'}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  updateFlags(p.id, {
                    is_spotlight: !p.is_spotlight,
                    spotlight_only: false,
                  })
                }
                className={`px-2.5 py-1 rounded-lg border ${
                  p.is_spotlight && !p.spotlight_only
                    ? 'bg-emerald-700/60 border-emerald-400'
                    : 'bg-white/5 border-white/15'
                }`}
              >
                Slider
              </button>
              <button
                type="button"
                onClick={() =>
                  updateFlags(p.id, {
                    is_spotlight: true,
                    spotlight_only: !p.spotlight_only,
                  })
                }
                className={`px-2.5 py-1 rounded-lg border ${
                  p.spotlight_only
                    ? 'bg-amber-700/60 border-amber-400'
                    : 'bg-white/5 border-white/15'
                }`}
              >
                Slider Only
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
