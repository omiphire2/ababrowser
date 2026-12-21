'use client';

import { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const CHOICE_KEY = 'aba_news_push_choice_v1';
const DEVICE_KEY = 'aba_push_device_key_v1';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((c) => c.charCodeAt(0)));
}

function getDeviceKey() {
  let key = localStorage.getItem(DEVICE_KEY);
  if (!key) {
    key = crypto.randomUUID
      ? crypto.randomUUID()
      : `dev_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(DEVICE_KEY, key);
  }
  return key;
}

export default function NewsPushPrompt() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CHOICE_KEY);
      if (!saved) {
        const t = setTimeout(() => setOpen(true), 900);
        return () => clearTimeout(t);
      }
    } catch {}
  }, []);

  const persistChoice = async (optIn: boolean) => {
    setSaving(true);
    try {
      localStorage.setItem(CHOICE_KEY, optIn ? 'yes' : 'no');
      const deviceKey = getDeviceKey();
      const { data: authData } = await supabase.auth
        .getUser()
        .catch(() => ({ data: { user: null } }));
      const userId = authData?.user?.id ?? null;

      let subJson: any = null;
      if (optIn && 'serviceWorker' in navigator && 'PushManager' in window) {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          const reg = await navigator.serviceWorker.register('/sw-push.js');
          const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
          if (vapidKey) {
            const existing = await reg.pushManager.getSubscription();
            const sub =
              existing ||
              (await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapidKey),
              }));
            subJson = sub.toJSON();
          }
        }
      }

      await fetch('/api/push/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_key: deviceKey,
          user_id: userId,
          platform: 'web',
          opt_in: optIn,
          subscription: subJson,
        }),
      });
    } catch {} finally {
      setSaving(false);
      setOpen(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 mx-auto max-w-md px-4">
      <div className="rounded-2xl border border-[#7d9956] bg-[#0e170b] p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2f3e22] text-[#c8e09e]">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Get News Updates?</h3>
              <p className="text-xs text-[#b7c7a5]">
                Receive alerts on your phone when breaking stories or events drop.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => persistChoice(false)}
            className="text-slate-400 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={() => persistChoice(true)}
            className="rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Yes, Notify Me'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => persistChoice(false)}
            className="rounded-xl border border-[#2c3d24] bg-[#070c06] hover:bg-[#141f10] px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-50"
          >
            No Thanks
          </button>
        </div>
      </div>
    </div>
  );
}
