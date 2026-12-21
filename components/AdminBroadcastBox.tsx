'use client';

import { useState } from 'react';
import { Megaphone, Send } from 'lucide-react';

export default function AdminBroadcastBox({ adminKey }: { adminKey: string }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [linkUrl, setLinkUrl] = useState('/fast-browser');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const handlePush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    setSending(true);
    setStatus(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (adminKey) headers['x-admin-key'] = adminKey;

      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          broadcast: true,
          title: title.trim(),
          body: body.trim(),
          linkUrl: linkUrl.trim() || '/fast-browser',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Push failed');
      setTitle('');
      setBody('');
      setStatus('Pushed to all users.');
    } catch (err: any) {
      setStatus(err?.message || 'Failed to push notification.');
    } finally {
      setSending(false);
    }
  };

  return (
    <form
      onSubmit={handlePush}
      className="rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-4 space-y-2.5"
    >
      <div className="flex items-center gap-2">
        <Megaphone className="h-4 w-4 text-[#c8e09e]" />
        <h2 className="text-sm font-bold text-white">Push Notification to All Users</h2>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Alert title (e.g. Breaking News)"
          className="rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
        />
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message for all users..."
          className="rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
        />
        <div className="flex gap-2">
          <input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="/fast-browser"
            className="flex-1 rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
          />
          <button
            type="submit"
            disabled={sending || (!title.trim() && !body.trim())}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Push</span>
          </button>
        </div>
      </div>
      {status && <p className="text-xs text-[#c8e09e]">{status}</p>}
    </form>
  );
}
