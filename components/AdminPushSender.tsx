'use client';

import { useEffect, useState } from 'react';
import { Bell, Clock, FilePlus2, Newspaper, Send, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Mode = 'post' | 'message' | 'create_post';

interface PostItem {
  id: string | number;
  title?: string;
  summary?: string;
  content?: string;
}

interface ScheduledJob {
  id: string;
  mode: Mode;
  title: string;
  body: string;
  url: string;
  send_at: string;
  status: string;
  sent_count: number;
  failed_count: number;
}

export default function AdminPushSender({
  posts = [],
  adminUserId,
}: {
  posts?: PostItem[];
  adminUserId?: string | null;
}) {
  const [mode, setMode] = useState<Mode>('message');
  const [selectedPostId, setSelectedPostId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('/fast-browser');
  const [category, setCategory] = useState('Breaking');

  // Timer controls
  const [useTimer, setUseTimer] = useState(false);
  const [delayMinutes, setDelayMinutes] = useState('15');
  const [customSendAt, setCustomSendAt] = useState('');

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [jobs, setJobs] = useState<ScheduledJob[]>([]);

  const loadJobs = async () => {
    try {
      const res = await fetch('/api/admin/push/schedule');
      const data = await res.json();
      if (res.ok && Array.isArray(data.jobs)) {
        setJobs(data.jobs);
      }
    } catch {}
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const pickPost = (id: string) => {
    setSelectedPostId(id);
    const post = posts.find((p) => String(p.id) === id);
    if (!post) return;
    setTitle(post.title || 'Breaking News');
    setBody((post.summary || post.content || post.title || '').slice(0, 180));
    setUrl(`/fast-browser/news/${post.id}`);
  };

  const resolveSendAtIso = () => {
    if (customSendAt) {
      const d = new Date(customSendAt);
      if (!Number.isNaN(d.getTime())) return d.toISOString();
    }
    const mins = Math.max(1, Number(delayMinutes) || 10);
    return new Date(Date.now() + mins * 60_000).toISOString();
  };

  const createPushPostIfNeeded = async (): Promise<{ postId: string | null; postUrl: string }> => {
    if (mode !== 'create_post') {
      return { postId: selectedPostId || null, postUrl: url.trim() || '/fast-browser' };
    }

    const { data, error } = await supabase
      .from('news')
      .insert({
        title: title.trim(),
        summary: body.trim().slice(0, 180),
        content: body.trim(),
        category: category.trim() || 'Breaking',
        author_id: adminUserId || null,
      })
      .select('id')
      .single();

    if (error || !data?.id) {
      throw new Error(error?.message || 'Could not create push post.');
    }

    const postId = String(data.id);
    const postUrl = `/fast-browser/news/${postId}`;
    setUrl(postUrl);
    return { postId, postUrl };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || busy) return;

    setBusy(true);
    setStatus(null);

    try {
      const { postId, postUrl } = await createPushPostIfNeeded();

      if (useTimer) {
        const sendAt = resolveSendAtIso();
        const res = await fetch('/api/admin/push/schedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode,
            newsId: postId,
            title: title.trim(),
            body: body.trim(),
            url: postUrl,
            sendAt,
            userId: adminUserId || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Failed to schedule push');
        setStatus(`Timer set for ${new Date(sendAt).toLocaleString()}.`);
        await loadJobs();
      } else {
        const res = await fetch('/api/admin/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            body: body.trim(),
            url: postUrl,
            newsId: postId,
            userId: adminUserId || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Failed to send push');
        setStatus(`Sent to ${data.sent} opted-in device(s) (${data.failed} failed).`);
        await loadJobs();
      }

      setTitle('');
      setBody('');
      setSelectedPostId('');
      setCustomSendAt('');
    } catch (err: any) {
      setStatus(err?.message || 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  const cancelJob = async (id: string) => {
    try {
      const res = await fetch('/api/admin/push/schedule', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'cancel' }),
      });
      if (res.ok) await loadJobs();
    } catch {}
  };

  return (
    <div className="space-y-4 rounded-2xl border border-[#2b3b24] bg-[#0b1209] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-[#c8e09e]" />
          <h3 className="text-sm font-bold text-white">Push Notification Center</h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setMode('message')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold border ${
              mode === 'message'
                ? 'border-[#8fb063] bg-[#2f3e22] text-white'
                : 'border-[#2b3b24] bg-[#070c06] text-slate-300'
            }`}
          >
            Message
          </button>
          <button
            type="button"
            onClick={() => setMode('post')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold border ${
              mode === 'post'
                ? 'border-[#8fb063] bg-[#2f3e22] text-white'
                : 'border-[#2b3b24] bg-[#070c06] text-slate-300'
            }`}
          >
            <Newspaper className="h-3 w-3" />
            <span>Push Post</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('create_post')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold border ${
              mode === 'create_post'
                ? 'border-[#8fb063] bg-[#2f3e22] text-white'
                : 'border-[#2b3b24] bg-[#070c06] text-slate-300'
            }`}
          >
            <FilePlus2 className="h-3 w-3" />
            <span>Make Push Post</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'post' && (
          <select
            value={selectedPostId}
            onChange={(e) => pickPost(e.target.value)}
            className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
          >
            <option value="">Choose an existing post to push...</option>
            {posts.map((p) => (
              <option key={String(p.id)} value={String(p.id)}>
                {p.title || `Post ${p.id}`}
              </option>
            ))}
          </select>
        )}

        {mode === 'create_post' && (
          <input
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g. Breaking, Local, Events)"
            className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
          />
        )}

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={mode === 'create_post' ? 'Post & notification headline' : 'Notification title'}
          className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
        />

        <textarea
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={mode === 'create_post' ? 'Full post / push message body' : 'Notification message'}
          className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
        />

        {mode !== 'create_post' && (
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="/fast-browser/news/..."
            className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
          />
        )}

        <div className="rounded-xl border border-[#24321e] bg-[#070c06] p-3 space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold text-[#dce8cb] cursor-pointer">
            <input
              type="checkbox"
              checked={useTimer}
              onChange={(e) => setUseTimer(e.target.checked)}
              className="accent-[#6e874c]"
            />
            <Clock className="h-3.5 w-3.5 text-[#c8e09e]" />
            <span>Schedule with a timer</span>
          </label>

          {useTimer && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Delay (minutes)</label>
                <input
                  type="number"
                  min={1}
                  value={delayMinutes}
                  onChange={(e) => setDelayMinutes(e.target.value)}
                  className="w-full rounded-lg border border-[#2b3b24] bg-[#0b1209] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Or exact date & time</label>
                <input
                  type="datetime-local"
                  value={customSendAt}
                  onChange={(e) => setCustomSendAt(e.target.value)}
                  className="w-full rounded-lg border border-[#2b3b24] bg-[#0b1209] px-2.5 py-1.5 text-xs text-white"
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
        >
          {useTimer ? <Clock className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
          <span>
            {busy
              ? 'Working...'
              : useTimer
              ? 'Set Timer & Queue Push'
              : mode === 'create_post'
              ? 'Create Post & Send Push'
              : 'Send Push Now'}
          </span>
        </button>

        {status && <p className="text-xs text-[#c8e09e]">{status}</p>}
      </form>

      {jobs.length > 0 && (
        <div className="space-y-2 border-t border-[#24321e] pt-3">
          <p className="text-xs font-semibold text-[#b7c7a5]">Queued & Recent Push Timers</p>
          <div className="space-y-1.5">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#24321e] bg-[#070c06] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{job.title}</p>
                  <p className="text-[11px] text-slate-400">
                    {job.status.toUpperCase()} • {new Date(job.send_at).toLocaleString()}
                    {job.status === 'sent' ? ` • ${job.sent_count} sent` : ''}
                  </p>
                </div>
                {job.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => cancelJob(job.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-900/60 bg-red-950/40 px-2 py-1 text-[11px] text-red-200 hover:bg-red-900/50"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Cancel</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
