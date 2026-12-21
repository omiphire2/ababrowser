'use client';

import SiteFooter from '@/components/SiteFooter';
import { Suspense, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { ArrowLeft } from 'lucide-react';

function UserByIdInner() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#070b14] text-white p-6 flex items-center justify-center">
          <p className="text-sm text-slate-400">Opening profile...</p>
        </main>
      }
    >
      <ProfileByIdContent />
    </Suspense>
  );
}

function ProfileByIdContent() {
  const params = useParams<{ userId: string }>();
  const router = useRouter();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    async function resolveProfile() {
      if (!params?.userId) return;
      const { data } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', params.userId)
        .maybeSingle();

      if (data?.username) {
        router.replace(`/fast-browser/u/${data.username}`);
      } else {
        setMissing(true);
      }
    }
    resolveProfile();
  }, [params?.userId, router]);

  return (
    <main className="min-h-screen bg-[#070b14] text-white p-6 flex items-center justify-center">
      <div className="max-w-md w-full bg-slate-900/80 border border-white/10 rounded-3xl p-6 text-center space-y-4">
        {!missing ? (
          <p className="text-sm text-slate-400">Opening profile...</p>
        ) : (
          <>
            <h1 className="text-lg font-bold">Profile not set up yet</h1>
            <p className="text-xs text-slate-400">
              This poster has not published a public username profile yet.
            </p>
            <Link
              href="/fast-browser"
              className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-xl text-xs font-semibold"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Feed
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function UserByIdPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#070b14] text-white flex items-center justify-center text-sm text-slate-400">
          Loading profile...
        </main>
      }
    >
      <UserByIdInner />
          <SiteFooter />
      </Suspense>
  );
}
