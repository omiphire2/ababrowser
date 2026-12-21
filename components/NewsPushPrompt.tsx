'use client';

import { useEffect, useState } from 'react';
import { Bell, Share, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const SUBSCRIBED_KEY = 'aba_news_push_subscribed_v1';
const DEVICE_KEY = 'aba_push_device_key_v1';

function isIosDevice() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const iPadOS = navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
  return /iPad|iPhone|iPod/.test(ua) || iPadOS;
}

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  const navStandalone = Boolean((navigator as any).standalone);
  const mqStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches;
  return navStandalone || mqStandalone;
}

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
  const [needsIosInstall, setNeedsIosInstall] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const checkSubscription = async () => {
      try {
        if (typeof window === 'undefined') return;

        const ios = isIosDevice();
        const standalone = isStandaloneMode();

        if (ios && !standalone) {
          if (active) {
            setNeedsIosInstall(true);
            setTimeout(() => {
              if (active) setOpen(true);
            }, 600);
          }
          return;
        }

        if (!('Notification' in window) || Notification.permission !== 'granted') {
          localStorage.removeItem(SUBSCRIBED_KEY);
          if (active) {
            setTimeout(() => {
              if (active) setOpen(true);
            }, 600);
          }
          return;
        }

        if ('serviceWorker' in navigator && 'PushManager' in window) {
          const reg = await navigator.serviceWorker.getRegistration('/sw-push.js');
          const sub = reg ? await reg.pushManager.getSubscription() : null;
          if (sub) {
            localStorage.setItem(SUBSCRIBED_KEY, '1');
            return;
          }
        }

        localStorage.removeItem(SUBSCRIBED_KEY);
        if (active) {
          setTimeout(() => {
            if (active) setOpen(true);
          }, 600);
        }
      } catch {
        if (active) setOpen(true);
      }
    };

    checkSubscription();
    return () => {
      active = false;
    };
  }, []);

  const handleDecline = async () => {
    setSaving(true);
    try {
      localStorage.removeItem(SUBSCRIBED_KEY);
      const deviceKey = getDeviceKey();
      const { data: authData } = await supabase.auth
        .getUser()
        .catch(() => ({ data: { user: null } }));

      await fetch('/api/push/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_key: deviceKey,
          user_id: authData?.user?.id ?? null,
          platform: isIosDevice() ? 'ios-web' : 'web',
          opt_in: false,
          subscription: null,
        }),
      }).catch(() => {});
    } finally {
      setSaving(false);
      setOpen(false);
    }
  };

  const handleAccept = async () => {
    setSaving(true);
    setMsg(null);
    try {
      if (isIosDevice() && !isStandaloneMode()) {
        setNeedsIosInstall(true);
        return;
      }

      const deviceKey = getDeviceKey();
      const { data: authData } = await supabase.auth
        .getUser()
        .catch(() => ({ data: { user: null } }));
      const userId = authData?.user?.id ?? null;

      let subJson: any = null;
      let subscribed = false;

      if ('Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window) {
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
            subscribed = Boolean(subJson?.endpoint);
          }
        } else if (perm === 'denied') {
          setMsg('Notifications are blocked in Settings. Enable them for ABA News.');
        }
      }

      await fetch('/api/push/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_key: deviceKey,
          user_id: userId,
          platform: isIosDevice() ? 'ios-web' : 'web',
          opt_in: subscribed,
          subscription: subJson,
        }),
      });

      if (subscribed) {
        localStorage.setItem(SUBSCRIBED_KEY, '1');
        setOpen(false);
      } else {
        localStorage.removeItem(SUBSCRIBED_KEY);
      }
    } catch {
      localStorage.removeItem(SUBSCRIBED_KEY);
      setMsg('Could not activate push on this device.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 mx-auto max-w-md px-4">
      <div className="rounded-2xl border border-[#7d9956] bg-[#0e170b] p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2f3e22] text-[#c8e09e]">
              {needsIosInstall ? <Share className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                {needsIosInstall ? 'Install on iPhone for Alerts' : 'Get News Updates?'}
              </h3>
              <p className="text-xs text-[#b7c7a5]">
                {needsIosInstall
                  ? 'On iPhone (iOS 16.4+), tap Share → Add to Home Screen, then open ABA News from your Home Screen to enable push.'
                  : 'Receive alerts on your phone when breaking stories or events drop.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDecline}
            className="text-slate-400 hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {msg && <p className="mt-2 text-xs text-amber-300">{msg}</p>}

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          {needsIosInstall ? (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="col-span-2 rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-3 py-2 text-xs font-bold text-white"
            >
              Got It
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={handleAccept}
                className="rounded-xl bg-[#4d6834] hover:bg-[#5d7b40] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Yes, Notify Me'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleDecline}
                className="rounded-xl border border-[#2c3d24] bg-[#070c06] hover:bg-[#141f10] px-3 py-2 text-xs font-semibold text-slate-200 disabled:opacity-50"
              >
                No Thanks
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
