'use client';

import { useEffect, useState } from 'react';
import { Check, Megaphone, Pencil, RefreshCw, Send, Trash2, X } from 'lucide-react';

interface BroadcastRow {
  id: string;
  title: string;
  body?: string | null;
  link_url?: string | null;
  created_at: string;
}

export default function AdminBroadcastBox({ adminKey }: { adminKey: string }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [linkUrl, setLinkUrl] = useState('/fast-browser');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const [rows, setRows] = useState<BroadcastRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editLink, setEditLink] = useState('/fast-browser');
  const [busyId, setBusyId] = useState<string | null>(null);

  const headers = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminKey) h['x-admin-key'] = adminKey;
    return h;
  };

  const loadBroadcasts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notifications?adminList=1', {
        headers: headers(),
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.notifications)) {
        setRows(data.notifications);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBroadcasts();
  }, [adminKey]);

  const handlePush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    setSending(true);
    setStatus(null);
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: headers(),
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
      await loadBroadcasts();
    } catch (err: any) {
      setStatus(err?.message || 'Failed to push notification.');
    } finally {
      setSending(false);
    }
  };

  const startEdit = (r: BroadcastRow) => {
    setEditingId(r.id);
    setEditTitle(r.title || '');
    setEditBody(r.body || '');
    setEditLink(r.link_url || '/fast-browser');
  };

  const saveEdit = async (id: string) => {
    setBusyId(id);
    setStatus(null);
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: headers(),
        body: JSON.stringify({
          adminEdit: true,
          id,
          title: editTitle.trim(),
          body: editBody.trim(),
          linkUrl: editLink.trim() || '/fast-browser',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Edit failed');
      setEditingId(null);
      setStatus('Notification updated.');
      await loadBroadcasts();
    } catch (err: any) {
      setStatus(err?.message || 'Failed to update notification.');
    } finally {
      setBusyId(null);
    }
  };

  const deleteNotification = async (id: string) => {
    setBusyId(id);
    setStatus(null);
    try {
      const res = await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: headers(),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Delete failed');
      if (editingId === id) setEditingId(null);
      setStatus('Notification deleted.');
      setRows((prev) => prev.filter((r) => r.id !== id));
    } catch (err: any) {
      setStatus(err?.message || 'Failed to delete notification.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-[#2b3b24] bg-[#0e170b] p-4 space-y-4">
      <form onSubmit={handlePush} className="space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#c8e09e]" />
            <h2 className="text-sm font-bold text-white">Push Notification to All Users</h2>
          </div>
          <button
            type="button"
            onClick={loadBroadcasts}
            className="rounded-lg p-1 text-[#b7c7a5] hover:bg-[#1b2816] hover:text-white"
            aria-label="Refresh broadcasts"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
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
            placeholder="Full message for all users..."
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

      <div className="space-y-2 border-t border-[#24321e] pt-3">
        <p className="text-xs font-semibold text-[#b7c7a5]">
          Sent Broadcasts ({rows.length})
        </p>

        {rows.length === 0 && !loading && (
          <p className="text-xs text-[#7f9668]">No broadcasts yet.</p>
        )}

        {rows.map((r) => (
          <div
            key={r.id}
            className="rounded-xl border border-[#24321e] bg-[#070c06] p-3 space-y-2"
          >
            {editingId === r.id ? (
              <div className="space-y-2">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Title"
                  className="w-full rounded-lg border border-[#3b522c] bg-[#0e170b] px-2.5 py-1.5 text-xs text-white"
                />
                <textarea
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  rows={3}
                  placeholder="Full message body"
                  className="w-full rounded-lg border border-[#3b522c] bg-[#0e170b] px-2.5 py-1.5 text-xs text-white"
                />
                <div className="flex items-center gap-2">
                  <input
                    value={editLink}
                    onChange={(e) => setEditLink(e.target.value)}
                    placeholder="/fast-browser"
                    className="flex-1 rounded-lg border border-[#3b522c] bg-[#0e170b] px-2.5 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => saveEdit(r.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Cancel</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white break-words">{r.title}</p>
                  {r.body && (
                    <p className="mt-0.5 text-xs text-[#c8d8b7] whitespace-pre-wrap break-words">
                      {r.body}
                    </p>
                  )}
                  <p className="mt-1 text-[10px] text-[#9cb575]">
                    {r.link_url || '/fast-browser'} · {new Date(r.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => startEdit(r)}
                    className="rounded-lg border border-[#3b522c] bg-[#162212] p-1.5 text-[#c8e09e] hover:bg-[#25331b]"
                    title="Edit notification"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => deleteNotification(r.id)}
                    className="rounded-lg border border-red-900/60 bg-red-950/40 p-1.5 text-red-300 hover:bg-red-900/50"
                    title="Delete notification"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
