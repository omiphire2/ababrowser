'use client';

import { useEffect, useState } from 'react';

const PRIVACY_POLICY_URL =
  'https://docs.google.com/document/d/e/2PACX-1vTDQkJrtlSMFqvK8u-dIGomMRRR9JV8-ooovsNCKU9yf4EJ1QPm430ZzEDKfq31IjTIbyVxQSJQdQEX/pub';

export default function SiteFooter() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="mt-12 border-t border-[#24321e] bg-[#070c06] px-4 py-6 text-center">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-3">
        <span className="chingo-cartoon-badge inline-block select-none text-2xl font-black uppercase tracking-[0.22em] text-[#4ade80] drop-shadow-[0_0_12px_rgba(74,222,128,0.45)]">
          CHINGO
        </span>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#9cb391]">
          <span>&copy; {year} ABA Browser. All rights reserved.</span>
          <span className="hidden text-[#2b3b24] sm:inline">&bull;</span>
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#dce8cb] underline-offset-4 hover:text-[#4ade80] hover:underline"
          >
            Privacy Policy
          </a>
        </div>

        <p className="max-w-2xl text-[11px] leading-relaxed text-[#718668]">
          This site uses third-party advertising services, including Google AdSense, which may use
          cookies and similar technologies to serve and personalize ads. See our Privacy Policy for
          details on data collection and your choices.
        </p>
      </div>

      <style jsx>{`
        .chingo-cartoon-badge {
          display: inline-block;
          animation: chingoCartoonBounce 1.8s ease-in-out infinite;
          transform-origin: center bottom;
        }

        @keyframes chingoCartoonBounce {
          0%,
          100% {
            transform: translateY(0px) rotate(-2deg) scale(1, 1);
          }
          20% {
            transform: translateY(-7px) rotate(3deg) scale(1.06, 0.95);
          }
          45% {
            transform: translateY(1px) rotate(-3deg) scale(0.95, 1.07);
          }
          70% {
            transform: translateY(-5px) rotate(2deg) scale(1.03, 0.98);
          }
        }
      `}</style>
    </footer>
  );
}
