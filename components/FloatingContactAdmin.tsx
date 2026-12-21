'use client';

import { useEffect, useState } from 'react';
import { MessageSquarePlus, Send, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export default function FloatingContactAdmin() {
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [subject, setSubject] = useState('Message to Admin');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data }) => {
        const u = data?.user;
        if (!u) return;
        setUserId(u.id);
        setSenderEmail((prev) => prev || u.email || '');
        setSenderName((prev) => prev || (u.user_metadata?.full_name as string) || '');
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sending) return;

    setSending(true);
    setStatus(null);
    try {
      const res = await fetch('/api/support/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          senderName,
          senderEmail,
          subject,
          message: message.trim(),
          pageUrl: typeof window !== 'undefined' ? window.location.href : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send message.');

      setStatus('Sent to admin. We will review it shortly.');
      setMessage('');
      setTimeout(() => {
        setOpen(false);
        setStatus(null);
      }, 1200);
    } catch (err: any) {
      setStatus(err?.message || 'Failed to send.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Contact Admin"
        title="Contact Admin"
        className="fixed bottom-40 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-[#8fb063] bg-[#2f3e22] text-[#dce8cb] shadow-xl transition hover:scale-105 hover:bg-[#3f532d]"
      >
        <MessageSquarePlus className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#7d9956] bg-[#0e170b] p-4 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#24321e] pb-2.5">
              <div>
                <h3 className="text-sm font-bold">Contact Admin</h3>
                <p className="text-[11px] text-[#b7c7a5]">
                  Report an issue, request a feature, or send feedback.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-white"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-3 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your name (optional)"
                  className="rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
                />
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
                />
              </div>

              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
              />

              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message to the admin..."
                className="w-full rounded-xl border border-[#2b3b24] bg-[#070c06] px-3 py-2 text-xs text-white"
              />

              <button
                type="submit"
                disabled={sending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sending ? 'Sending...' : 'Send to Admin'}</span>
              </button>

              {status && <p className="text-xs text-[#c8e09e]">{status}</p>}
            </form>
          </div>
        </div>
      )}
    </>
  );
}
