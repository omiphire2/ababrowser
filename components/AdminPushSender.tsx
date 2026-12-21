'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';

export default function AdminPushSender({
  posts = [],
  adminUserId,
}: {
  posts?: Array<{ id: string | number; title?: string; summary?: string }>;
  adminUserId?: string | null;
}) {
  const [selectedPostId, setSelectedPostId] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('/fast-browser');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const pickPost = (id: string) => {
    setSelectedPostId(id);
    const post = posts.find((p) => String(p.id) === id);
    if (!post) return;
    setTitle(post.title || 'Breaking News');
    setBody((post.summary || post.title || '').slice(0, 160));
    setUrl(`/fast-browser/news/${post.id}`);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || sending) return;
    setSending(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/push/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          url: url.trim() || '/fast-browser',
          newsId: selectedPostId || null,
          userId: adminUserId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to send');
      setStatus(`Sent to ${data.sent} opted-in device(s) (${data.failed} failed).`);
      setTitle('');
      setBody('');
      setSelectedPostId('');
    } catch (err: any) {
      setStatus(err?.message || 'Send failed.');
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSend} className="space-y-3 rounded-2xl border border-[#2b3b24] bg-[#0b1209] p-4">
      <h3 className="text-sm font-bold text-white">Send Push Notification</h3>

      {posts.length > 0 && (
        <select
          value={selectedPostId}
          onChange={(e) => pickPost(e.target.value)}
          className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
        >
          <option value="">Custom message (or pick a post)</option>
          {posts.map((p) => (
            <option key={String(p.id)} value={String(p.id)}>
              {p.title || `Post ${p.id}`}
            </option>
          ))}
        </select>
      )}

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Notification title"
        className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
      />

      <textarea
        rows={3}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Notification message"
        className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
      />

      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="/fast-browser/news/..."
        className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
      />

      <button
        type="submit"
        disabled={sending}
        className="inline-flex items-center gap-2 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
      >
        <Send className="h-3.5 w-3.5" />
        <span>{sending ? 'Sending...' : 'Send Push Notification'}</span>
      </button>

      {status && <p className="text-xs text-[#c8e09e]">{status}</p>}
    </form>
  );
}
