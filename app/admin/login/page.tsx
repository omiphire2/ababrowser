'use client';

import SiteFooter from '@/components/SiteFooter';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

const ADMIN_EMAIL = 'honourmoses@gmail.com';

export default function AdminLoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const evaluateSession = async () => {
      const { data } = await supabase.auth.getUser();
      const user = data?.user ?? null;

      if (!active) return;

      if (!user) {
        setChecking(false);
        return;
      }

      if (user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        router.replace('/admin');
        return;
      }

      setMessage(`Signed in as ${user.email}, which is not authorized for Admin Panel.`);
      setChecking(false);
    };

    evaluateSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      if (!active) return;
      if (user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        router.replace('/admin');
      } else if (user) {
        setMessage(`Signed in as ${user.email}, which is not authorized for Admin Panel.`);
        setChecking(false);
      } else {
        setChecking(false);
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [router]);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setMessage(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/admin`,
      },
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    setMessage(null);
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900/90 p-6 space-y-5">
        <div className="space-y-1 text-center">
          <h1 className="text-xl font-bold">ABA Browser Admin</h1>
          <p className="text-sm text-slate-400">
            Sign in with your authorized Google account to access Admin Panel.
          </p>
        </div>

        {message && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            {message}
          </div>
        )}

        {checking ? (
          <div className="py-3 text-center text-sm text-slate-400">Checking session...</div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 py-2.5 px-4 text-sm font-semibold transition"
            >
              {loading ? 'Redirecting...' : 'Sign in with Google'}
            </button>

            {message && (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={loading}
                className="w-full rounded-xl border border-slate-700 hover:bg-slate-800 py-2 px-4 text-xs font-medium text-slate-200 transition"
              >
                Sign out of this Google account
              </button>
            )}
          </div>
        )}

        <div className="pt-2 text-center">
          <Link href="/fast-browser" className="text-xs text-slate-400 hover:text-white">
            Back to News &amp; Events
          </Link>
        </div>
      </div>
          <SiteFooter />
      </main>
  );
}
