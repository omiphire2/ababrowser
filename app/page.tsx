'use client';

import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { Download, Smartphone, Laptop, Globe } from 'lucide-react';


const ADMIN_EMAIL = 'honourmoses@gmail.com';

function HeaderAuthButton() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });
    return () => sub?.subscription?.unsubscribe();
  }, []);

  const handleGoogleSignIn = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}`,
      },
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  const isAdmin = user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  if (!user) {
    return (
      <button
        onClick={handleGoogleSignIn}
        className="text-sm font-medium text-white/90 hover:text-white transition"
      >
        Sign in with Google
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {isAdmin && (
        <Link
          href="/admin"
          className="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition"
        >
          Admin Panel
        </Link>
      )}
      <button
        onClick={handleSignOut}
        className="text-sm font-medium text-white/80 hover:text-white transition"
      >
        Sign out
      </button>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#070b14] text-white p-6">Loading...</main>}>
      <HomeContent />
    </Suspense>
  );
}

function HomeContent() {
  const [settings, setSettings] = useState<any>(null);
  const [downloads, setDownloads] = useState<any[]>([]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [{ data: settingsData }, { data: downloadsData }] = await Promise.all([
          supabase.from('site_settings').select('*').eq('id', 1).single(),
          supabase.from('app_downloads').select('*'),
        ]);
        if (!active) return;
        setSettings(settingsData || null);
        setDownloads(downloadsData || []);
      } catch {
        // Keep fallback UI on transient Supabase/network errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const getPlatform = (platform: string) => downloads.find((d) => d.platform === platform);
  const android = getPlatform('android');
  const ios = getPlatform('ios');
  const windows = getPlatform('windows');

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="ABA Browser Logo" className="h-10 w-10 rounded-lg object-contain" />
          ) : (
            <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center font-bold">AB</div>
          )}
          <span className="text-xl font-bold">{settings?.site_name || 'ABA Browser'}</span>
        </div>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/fast-browser" className="text-slate-300 hover:text-white flex items-center gap-1.5">
            <Globe className="w-4 h-4" /> News & Events
          </Link>
          <HeaderAuthButton />
        </nav>
      </header>

      <section className="flex-1 max-w-5xl mx-auto px-6 py-20 text-center">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6">
          Fast, Clean & Local <span className="text-blue-500">Web Browsing</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-12">
          Download ABA Browser on Android, iPhone, or Windows. Stay updated with verified news and local occasions right from your start page.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Android', icon: Smartphone, data: android, desc: 'APK or Play Store' },
            { label: 'iPhone (iOS)', icon: Smartphone, data: ios, desc: 'App Store / Direct' },
            { label: 'Windows', icon: Laptop, data: windows, desc: 'Installer (.exe) or Store' },
          ].map(({ label, icon: Icon, data, desc }) => (
            <div key={label} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col items-center">
              <Icon className="w-10 h-10 text-blue-400 mb-4" />
              <h2 className="text-xl font-semibold mb-1">{label}</h2>
              <p className="text-slate-400 text-sm mb-4">{data?.version ? `Version ${data.version}` : desc}</p>
              {data?.url ? (
                <a
                  href={data.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 font-medium flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Download
                </a>
              ) : (
                <button disabled className="w-full py-2.5 px-4 rounded-xl bg-slate-800 text-slate-500 font-medium cursor-not-allowed">
                  Coming Soon
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#070b14] text-white p-6">Loading...</main>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const { data: settings } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .single();

  const { data: downloads } = await supabase
    .from('app_downloads')
    .select('*');

  const getPlatform = (p: string) => downloads?.find((d) => d.platform === p);
  const android = getPlatform('android');
  const ios = getPlatform('ios');
  const windows = getPlatform('windows');

  return (
    <main className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-6 py-5 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-3">
          {settings?.logo_url ? (
            <img src={settings.logo_url} alt="ABA Browser Logo" className="h-10 w-10 rounded-lg object-contain" />
          ) : (
            <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center font-bold">AB</div>
          )}
          <span className="text-xl font-bold">{settings?.site_name || 'ABA Browser'}</span>
        </div>
        <nav className="flex items-center gap-5 text-sm">
          <Link href="/fast-browser" className="text-slate-300 hover:text-white flex items-center gap-1.5">
            <Globe className="w-4 h-4" /> News & Events
          </Link>
          <HeaderAuthButton />
        </nav>
      </header>

      <section className="flex-1 max-w-5xl mx-auto px-6 py-20 text-center">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6">
          Fast, Clean & Local <span className="text-blue-500">Web Browsing</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto mb-12">
          Download ABA Browser on Android, iPhone, or Windows. Stay updated with verified news and local occasions right from your start page.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { label: 'Android', icon: Smartphone, data: android, desc: 'APK or Play Store' },
            { label: 'iPhone (iOS)', icon: Smartphone, data: ios, desc: 'App Store / Direct' },
            { label: 'Windows', icon: Laptop, data: windows, desc: 'Installer (.exe) or Store' },
          ].map(({ label, icon: Icon, data, desc }) => (
            <div key={label} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col items-center">
              <Icon className="w-10 h-10 text-blue-400 mb-4" />
              <h2 className="text-xl font-semibold mb-1">{label}</h2>
              <p className="text-slate-400 text-sm mb-4">{data?.version ? `Version ${data.version}` : desc}</p>
              {data?.url ? (
                <a
                  href={data.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 font-medium flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Download
                </a>
              ) : (
                <button disabled className="w-full py-2.5 px-4 rounded-xl bg-slate-800 text-slate-500 font-medium cursor-not-allowed">
                  Coming Soon
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
