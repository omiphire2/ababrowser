'use client';

import { useEffect, useState } from 'react';

const PRIVACY_POLICY_URL =
  'https://docs.google.com/document/d/e/2PACX-1vTDQkJrtlSMFqvK8u-dIGomMRRR9JV8-ooovsNCKU9yf4EJ1QPm430ZzEDKfq31IjTIbyVxQSJQdQEX/pub';

const LETTERS = [
  { char: 'C', anim: 'camoJump', delay: '0s', eyeY: 25, mouthY: 36, smile: 'M 21 35 Q 25 40 29 35' },
  { char: 'H', anim: 'camoDive', delay: '0.18s', eyeY: 22, mouthY: 34, smile: 'M 20 33 Q 25 38 30 33' },
  { char: 'I', anim: 'camoFlip', delay: '0.36s', eyeY: 21, mouthY: 33, smile: 'M 21 32 Q 25 36 29 32' },
  { char: 'N', anim: 'camoJump', delay: '0.54s', eyeY: 22, mouthY: 34, smile: 'M 20 33 Q 25 39 30 33' },
  { char: 'G', anim: 'camoDive', delay: '0.72s', eyeY: 24, mouthY: 35, smile: 'M 21 34 Q 25 39 29 34' },
  { char: 'O', anim: 'camoFlip', delay: '0.9s', eyeY: 23, mouthY: 34, smile: 'M 20 33 Q 25 38 30 33' },
] as const;

export default function SiteFooter() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="mt-12 border-t border-[#24321e] bg-[#070c06] px-4 py-7 text-center overflow-hidden">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-4">
        <div
          className="flex flex-wrap items-end justify-center gap-1 sm:gap-2 pt-3 pb-1"
          aria-label="CHINGO"
        >
          {LETTERS.map((item, idx) => (
            <svg
              key={item.char}
              viewBox="0 0 50 74"
              className="chingo-mascot h-16 w-11 sm:h-20 sm:w-14 select-none drop-shadow-[0_4px_10px_rgba(74,222,128,0.3)]"
              style={{
                animationName: item.anim,
                animationDuration: '5.5s',
                animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                animationIterationCount: 'infinite',
                animationDelay: item.delay,
              }}
              role="img"
              aria-hidden="true"
            >
              <defs>
                <pattern
                  id={`camo-${idx}`}
                  width="18"
                  height="18"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="18" height="18" fill="#2d5a27" />
                  <path d="M0 4 Q5 0 9 5 T18 4 L18 11 Q12 14 6 9 T0 11 Z" fill="#4f7d3a" />
                  <ellipse cx="4" cy="14" rx="4" ry="2.5" fill="#1e3d1a" />
                  <ellipse cx="14" cy="5" rx="3.5" ry="2" fill="#82a85b" />
                  <circle cx="11" cy="15" r="2.2" fill="#6b5e36" />
                </pattern>
              </defs>

              {/* Left & Right Ears */}
              <circle cx="8" cy="24" r="4.5" fill="#4f7d3a" stroke="#182e14" strokeWidth="1.5" />
              <circle cx="42" cy="24" r="4.5" fill="#4f7d3a" stroke="#182e14" strokeWidth="1.5" />
              <circle cx="8" cy="24" r="2" fill="#9bd67b" />
              <circle cx="42" cy="24" r="2" fill="#9bd67b" />

              {/* Left Arm & Hand */}
              <g className="chingo-arm-l">
                <path
                  d="M 10 34 Q 2 30 4 22"
                  fill="none"
                  stroke="#182e14"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 10 34 Q 2 30 4 22"
                  fill="none"
                  stroke="#4f7d3a"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="4" cy="21" r="3" fill="#82a85b" stroke="#182e14" strokeWidth="1.2" />
              </g>

              {/* Right Arm & Hand */}
              <g className="chingo-arm-r">
                <path
                  d="M 40 34 Q 48 30 46 22"
                  fill="none"
                  stroke="#182e14"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
                <path
                  d="M 40 34 Q 48 30 46 22"
                  fill="none"
                  stroke="#4f7d3a"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="46" cy="21" r="3" fill="#82a85b" stroke="#182e14" strokeWidth="1.2" />
              </g>

              {/* Legs & Military Boots */}
              <line x1="19" y1="48" x2="17" y2="62" stroke="#182e14" strokeWidth="5" strokeLinecap="round" />
              <line x1="19" y1="48" x2="17" y2="62" stroke="#365c2e" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="31" y1="48" x2="33" y2="62" stroke="#182e14" strokeWidth="5" strokeLinecap="round" />
              <line x1="31" y1="48" x2="33" y2="62" stroke="#365c2e" strokeWidth="2.8" strokeLinecap="round" />
              <rect x="10" y="60" width="11" height="6" rx="2.5" fill="#1b2618" stroke="#0d140b" strokeWidth="1.2" />
              <rect x="29" y="60" width="11" height="6" rx="2.5" fill="#1b2618" stroke="#0d140b" strokeWidth="1.2" />

              {/* Camo Letter Body */}
              <text
                x="25"
                y="45"
                textAnchor="middle"
                fontSize="40"
                fontWeight="900"
                fontFamily="system-ui, -apple-system, sans-serif"
                fill={`url(#camo-${idx})`}
                stroke="#d9f99d"
                strokeWidth="1.8"
                paintOrder="stroke fill"
              >
                {item.char}
              </text>

              {/* Eyes */}
              <circle cx="20" cy={item.eyeY} r="3.4" fill="#ffffff" stroke="#182e14" strokeWidth="1" />
              <circle cx="30" cy={item.eyeY} r="3.4" fill="#ffffff" stroke="#182e14" strokeWidth="1" />
              <circle cx="20.6" cy={item.eyeY} r="1.6" fill="#0b140a" />
              <circle cx="30.6" cy={item.eyeY} r="1.6" fill="#0b140a" />
              <circle cx="21.2" cy={item.eyeY - 0.7} r="0.6" fill="#ffffff" />
              <circle cx="31.2" cy={item.eyeY - 0.7} r="0.6" fill="#ffffff" />

              {/* Mouth */}
              <path
                d={item.smile}
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          ))}
        </div>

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
        .chingo-mascot {
          transform-origin: center bottom;
          will-change: transform, opacity;
        }

        .chingo-arm-l {
          transform-origin: 10px 34px;
          animation: armWaveL 1.1s ease-in-out infinite alternate;
        }

        .chingo-arm-r {
          transform-origin: 40px 34px;
          animation: armWaveR 1.1s ease-in-out infinite alternate;
        }

        @keyframes armWaveL {
          from {
            transform: rotate(-10deg);
          }
          to {
            transform: rotate(16deg);
          }
        }

        @keyframes armWaveR {
          from {
            transform: rotate(10deg);
          }
          to {
            transform: rotate(-16deg);
          }
        }

        /* Jump in from left-bottom with squash & stretch */
        @keyframes camoJump {
          0% {
            opacity: 0;
            transform: translate3d(-45px, 28px, 0) scale(0.5);
          }
          14% {
            opacity: 1;
            transform: translate3d(-12px, -22px, 0) scale(0.95, 1.12);
          }
          24% {
            transform: translate3d(0, 2px, 0) scale(1.12, 0.88);
          }
          32% {
            transform: translate3d(0, -6px, 0) scale(0.98, 1.04);
          }
          40%,
          78% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1, 1);
          }
          86% {
            transform: translate3d(0, -10px, 0) scale(1.04);
          }
          100% {
            opacity: 0;
            transform: translate3d(35px, 22px, 0) scale(0.6);
          }
        }

        /* Dive in from above */
        @keyframes camoDive {
          0% {
            opacity: 0;
            transform: translate3d(0, -56px, 0) rotate(-18deg) scale(0.65);
          }
          16% {
            opacity: 1;
            transform: translate3d(0, 6px, 0) rotate(8deg) scale(1.15, 0.82);
          }
          26% {
            transform: translate3d(0, -10px, 0) rotate(-4deg) scale(0.94, 1.08);
          }
          36%,
          78% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          88% {
            opacity: 1;
            transform: translate3d(0, 4px, 0) scale(0.95);
          }
          100% {
            opacity: 0;
            transform: translate3d(0, -48px, 0) rotate(14deg) scale(0.65);
          }
        }

        /* Flip in 360 degrees */
        @keyframes camoFlip {
          0% {
            opacity: 0;
            transform: translate3d(28px, -18px, 0) rotate(-360deg) scale(0.45);
          }
          22% {
            opacity: 1;
            transform: translate3d(0, 2px, 0) rotate(12deg) scale(1.08, 0.92);
          }
          34%,
          78% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          90% {
            opacity: 1;
            transform: translate3d(0, -8px, 0) rotate(180deg) scale(0.85);
          }
          100% {
            opacity: 0;
            transform: translate3d(-24px, -18px, 0) rotate(360deg) scale(0.45);
          }
        }
      `}</style>
    </footer>
  );
}
